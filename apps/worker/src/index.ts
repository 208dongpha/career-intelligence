import { Hono } from 'hono';
import type { Update } from 'grammy/types';
import {
  isAllowedCallbackData,
  processLocalUpdate,
  SYNTHETIC_BOT_ID,
  type LocalIntent,
} from './bot';
import { Phase02Service, type Phase02Store } from './phase02';

type Bindings = {
  TELEGRAM_WEBHOOK_SECRET?: string;
  TELEGRAM_OWNER_IDS?: string;
  PHASE02_STORE?: Phase02Store;
};

const app = new Hono<{ Bindings: Bindings }>();

const MAX_WEBHOOK_BODY_BYTES = 64 * 1024;

type TimingSafeSubtleCrypto = SubtleCrypto & {
  timingSafeEqual?: (
    a: ArrayBuffer | ArrayBufferView,
    b: ArrayBuffer | ArrayBufferView,
  ) => boolean;
};

class BodyTooLargeError extends Error {}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  const length = Math.max(a.byteLength, b.byteLength);
  let difference = a.byteLength ^ b.byteLength;
  for (let i = 0; i < length; i++) {
    difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return difference === 0;
}

function timingSafeSecretEqual(provided: string, expected: string): boolean {
  const encoder = new TextEncoder();
  const providedBytes = encoder.encode(provided);
  const expectedBytes = encoder.encode(expected);
  const subtle = crypto.subtle as TimingSafeSubtleCrypto;

  // Cloudflare Workers exposes this non-standard Web Crypto extension. Node's
  // local Web Crypto used by Vitest does not, so use a constant-time fallback.
  if (
    providedBytes.byteLength === expectedBytes.byteLength &&
    typeof subtle.timingSafeEqual === 'function'
  ) {
    return subtle.timingSafeEqual(providedBytes, expectedBytes);
  }

  return constantTimeEqual(providedBytes, expectedBytes);
}

async function readBodyBytes(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array> {
  if (!request.body) {
    return new Uint8Array();
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new BodyTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

app.get('/health', (c) => c.json({ status: 'ok' }));
app.get('/ready', (c) => c.json({ status: 'ready' }));

app.post('/telegram/webhook', async (c) => {
  const expectedSecret = c.env.TELEGRAM_WEBHOOK_SECRET;
  const ownerIds = new Set(
    (c.env.TELEGRAM_OWNER_IDS ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  );

  if (!expectedSecret || ownerIds.size === 0) {
    return c.json({ error: { code: 'NOT_CONFIGURED' } }, 503);
  }

  const providedSecret = c.req.header('x-telegram-bot-api-secret-token');
  if (
    !providedSecret ||
    !timingSafeSecretEqual(providedSecret, expectedSecret)
  ) {
    return c.json({ error: { code: 'UNAUTHORIZED' } }, 401);
  }

  let update: unknown;
  try {
    const bytes = await readBodyBytes(c.req.raw, MAX_WEBHOOK_BODY_BYTES);
    update = JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return c.json(
        {
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Request body exceeds 64 KiB',
          },
        },
        413,
      );
    }
    return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
  }

  if (typeof update !== 'object' || update === null) {
    return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
  }

  const body = update as {
    update_id?: unknown;
    message?: {
      chat?: { id?: unknown; type?: unknown };
      from?: { id?: unknown };
    };
    callback_query?: {
      id?: unknown;
      data?: unknown;
      from?: { id?: unknown };
      message?: { chat?: { id?: unknown; type?: unknown } };
    };
  };
  const { update_id: updateId, message, callback_query: callbackQuery } = body;
  if (typeof updateId !== 'number' || !Number.isSafeInteger(updateId)) {
    return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
  }

  const processAndRespond = async (
    chatId: number,
    userId: number,
    presetResult?: LocalIntent,
  ) => {
    const store = c.env.PHASE02_STORE;
    if (!store) {
      return c.json({ error: { code: 'DATABASE_NOT_CONFIGURED' } }, 503);
    }

    const service = new Phase02Service(store, SYNTHETIC_BOT_ID);
    let identity;
    try {
      identity = await service.resolveIdentity(userId);
    } catch {
      return c.json({ error: { code: 'IDENTITY_UNAVAILABLE' } }, 503);
    }

    const decision = await service.claimUpdate(identity.userId, updateId);
    if (decision.decision === 'duplicate') {
      return c.json({
        accepted: true,
        mode: 'local-synthetic',
        update_id: updateId,
        processing: 'duplicate-completed',
      });
    }
    if (decision.decision === 'in-progress') {
      return c.json({ error: { code: 'UPDATE_IN_PROGRESS' } }, 409);
    }
    if (decision.decision === 'failed' || decision.decision === 'unknown') {
      return c.json({ error: { code: 'CLAIM_FAILED' } }, 503);
    }

    const claim = decision.claim;
    let result = presetResult;
    try {
      if (!result) {
        result = (await processLocalUpdate(update as Update)) ?? {
          kind: 'unsupported',
          reason: 'no-local-handler',
          chatId,
          userId,
        };
        if (result.kind === 'command' && result.command === 'start') {
          await service.startOnboarding(identity.userId, identity.userId);
        }
      }
      const completed = await service.completeUpdate(
        identity.userId,
        updateId,
        claim.leaseToken,
      );
      if (!completed) {
        return c.json({ error: { code: 'UPDATE_LEASE_LOST' } }, 409);
      }
    } catch {
      await service
        .failUpdate(
          identity.userId,
          updateId,
          claim.leaseToken,
          'processing failed',
        )
        .catch(() => undefined);
      return c.json({ error: { code: 'PROCESSING_FAILED' } }, 500);
    }

    // Local/synthetic acknowledgement only: no Bot API call or delivery.
    return c.json({
      accepted: true,
      mode: 'local-synthetic',
      update_id: updateId,
      processing: 'completed',
      result,
    });
  };

  if (message) {
    if (
      !message.chat ||
      !message.from ||
      !Number.isSafeInteger(message.chat.id) ||
      !Number.isSafeInteger(message.from.id)
    ) {
      return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
    }

    if (message.chat.type !== 'private') {
      return c.json({ error: { code: 'FORBIDDEN' } }, 403);
    }

    const chatId = message.chat.id as number;
    const userId = message.from.id as number;
    if (chatId !== userId) {
      return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
    }

    if (!ownerIds.has(String(userId))) {
      return c.json({ error: { code: 'FORBIDDEN' } }, 403);
    }

    return processAndRespond(chatId, userId);
  }

  if (callbackQuery) {
    const callbackChat = callbackQuery.message?.chat;
    if (
      typeof callbackQuery.id !== 'string' ||
      callbackQuery.id.length === 0 ||
      !callbackQuery.from ||
      !callbackChat ||
      !Number.isSafeInteger(callbackQuery.from.id) ||
      !Number.isSafeInteger(callbackChat.id)
    ) {
      return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
    }

    if (callbackChat.type !== 'private') {
      return c.json({ error: { code: 'FORBIDDEN' } }, 403);
    }

    const chatId = callbackChat.id as number;
    const userId = callbackQuery.from.id as number;
    if (chatId !== userId) {
      return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
    }

    if (!ownerIds.has(String(userId))) {
      return c.json({ error: { code: 'FORBIDDEN' } }, 403);
    }

    const data = callbackQuery.data;
    if (
      typeof data !== 'string' ||
      data.length === 0 ||
      new TextEncoder().encode(data).byteLength > 64
    ) {
      return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
    }

    if (!isAllowedCallbackData(data)) {
      return processAndRespond(chatId, userId, {
        kind: 'unsupported',
        reason: 'unsupported-callback',
        chatId,
        userId,
      });
    }

    return processAndRespond(chatId, userId);
  }

  return c.json({ error: { code: 'INVALID_UPDATE' } }, 400);
});

app.notFound((c) =>
  c.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404),
);

app.onError((_error, c) =>
  c.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
    500,
  ),
);

export default app;

import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/index';
import { InMemoryPhase02Store } from '../src/phase02';

describe('health endpoints', () => {
  it('returns healthy status', async () => {
    const response = await app.request('/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('returns ready status', async () => {
    const response = await app.request('/ready');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ready' });
  });

  it('returns a consistent JSON error for an unknown path', async () => {
    const response = await app.request('/unknown');
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  it('rejects unsupported methods with the same error contract', async () => {
    const response = await app.request('/health', { method: 'POST' });
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });
});

describe('synthetic Telegram webhook feasibility PoC', () => {
  const phase02Store = new InMemoryPhase02Store();
  const env = {
    TELEGRAM_WEBHOOK_SECRET: 'synthetic-test-secret',
    TELEGRAM_OWNER_IDS: '12345',
    PHASE02_STORE: phase02Store,
  };

  beforeEach(() => {
    phase02Store.reset();
  });
  const update = (
    chatType = 'private',
    userId = 12345,
    text = '/start',
  ) => {
    const command = text.split(' ')[0];
    return {
      update_id: 9001,
      message: {
        message_id: 1,
        date: 1767225600,
        chat: {
          id: userId,
          type: chatType,
          first_name: 'Synthetic Owner',
          username: 'synthetic_owner',
        },
        from: {
          id: userId,
          is_bot: false,
          first_name: 'Synthetic Owner',
          username: 'synthetic_owner',
          language_code: 'en',
        },
        text,
        ...(command.startsWith('/')
          ? {
              entities: [
                {
                  type: 'bot_command',
                  offset: 0,
                  length: command.length,
                },
              ],
            }
          : {}),
      },
    };
  };
  const callbackUpdate = ({
    fromId = 12345,
    chatId = fromId,
    chatType = 'private',
    data = 'menu:help',
    includeMessage = true,
    includeChat = true,
  }: {
    fromId?: number;
    chatId?: number;
    chatType?: string;
    data?: string;
    includeMessage?: boolean;
    includeChat?: boolean;
  } = {}) => ({
    update_id: 9002,
    callback_query: {
      id: 'synthetic-callback',
      from: {
        id: fromId,
        is_bot: false,
        first_name: 'Synthetic Owner',
        username: 'synthetic_owner',
      },
      chat_instance: 'synthetic-chat-instance',
      data,
      ...(includeMessage
        ? {
            message: {
              message_id: 2,
              date: 1767225600,
              ...(includeChat
                ? {
                    chat: {
                      id: chatId,
                      type: chatType,
                      first_name: 'Synthetic Owner',
                      username: 'synthetic_owner',
                    },
                  }
                : {}),
            },
          }
        : {}),
    },
  });

  const maxBodyBytes = 64 * 1024;
  const streamRequest = (
    body: ReadableStream<Uint8Array>,
    secret = env.TELEGRAM_WEBHOOK_SECRET,
  ) =>
    new Request('http://localhost/telegram/webhook', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-telegram-bot-api-secret-token': secret,
      },
      body,
      duplex: 'half',
    } as RequestInit & { duplex: 'half' });
  const jsonError = async (response: Response) =>
    (await response.json()) as { error: { code: string; message?: string } };

  it('accepts an authenticated private update from the allowlisted owner', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9001,
      processing: 'completed',
      result: {
        kind: 'command',
        command: 'start',
        chatId: 12345,
        userId: 12345,
      },
    });

    const identity = await phase02Store.resolveUser(9001, 12345);
    const settings = await phase02Store.getSettings(identity.userId);
    expect(settings?.onboardingStatus).toBe('in_progress');
    expect(settings?.onboardingStep).toBe('welcome');
  });

  it('does not repeat a completed duplicate update', async () => {
    const request = () =>
      app.request(
        '/telegram/webhook',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
          },
          body: JSON.stringify(update()),
        },
        env,
      );

    expect((await request()).status).toBe(200);
    const duplicate = await request();
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9001,
      processing: 'duplicate-completed',
    });
  });

  it('does not process an in-progress update', async () => {
    const identity = await phase02Store.resolveUser(9001, 12345);
    await phase02Store.claim(
      { botId: 9001, ownerId: identity.userId, updateId: 9001 },
      { leaseMs: 30_000, maxAttempts: 3 },
    );

    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      env,
    );

    expect(response.status).toBe(409);
    expect(await jsonError(response)).toEqual({
      error: { code: 'UPDATE_IN_PROGRESS' },
    });
  });

  it('does not acknowledge an exhausted failed claim as success', async () => {
    const identity = await phase02Store.resolveUser(9001, 12345);
    const key = { botId: 9001, ownerId: identity.userId, updateId: 9001 };
    for (let attempt = 0; attempt < 3; attempt++) {
      const claim = await phase02Store.claim(key, {
        leaseMs: 30_000,
        maxAttempts: 3,
      });
      expect(claim.status).toBe('claimed');
      if (claim.status !== 'claimed') return;
      await phase02Store.fail(key, claim.leaseToken, 'synthetic');
    }

    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      env,
    );

    expect(response.status).toBe(503);
    expect(await jsonError(response)).toEqual({
      error: { code: 'CLAIM_FAILED' },
    });
  });

  it('fails closed when no Phase 02 store is configured', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      {
        TELEGRAM_WEBHOOK_SECRET: env.TELEGRAM_WEBHOOK_SECRET,
        TELEGRAM_OWNER_IDS: env.TELEGRAM_OWNER_IDS,
      },
    );

    expect(response.status).toBe(503);
    expect(await jsonError(response)).toEqual({
      error: { code: 'DATABASE_NOT_CONFIGURED' },
    });
  });

  it('fails closed when the durable claim store is uncertain', async () => {
    const uncertainStore = new InMemoryPhase02Store();
    uncertainStore.claim = async () => {
      throw new Error('synthetic store unavailable');
    };

    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      { ...env, PHASE02_STORE: uncertainStore },
    );

    expect(response.status).toBe(503);
    expect(await jsonError(response)).toEqual({
      error: { code: 'CLAIM_FAILED' },
    });
  });

  it('does not acknowledge a lost lease as success', async () => {
    const lostStore = new InMemoryPhase02Store();
    lostStore.complete = async () => false;

    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      { ...env, PHASE02_STORE: lostStore },
    );

    expect(response.status).toBe(409);
    expect(await jsonError(response)).toEqual({
      error: { code: 'UPDATE_LEASE_LOST' },
    });
  });

  it('fails closed when identity resolution is unavailable', async () => {
    const failingStore = new InMemoryPhase02Store();
    failingStore.resolveUser = async () => {
      throw new Error('synthetic identity unavailable');
    };

    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      { ...env, PHASE02_STORE: failingStore },
    );

    expect(response.status).toBe(503);
    expect(await jsonError(response)).toEqual({
      error: { code: 'IDENTITY_UNAVAILABLE' },
    });
  });

  it('does not acknowledge a processing failure as success', async () => {
    const failingStore = new InMemoryPhase02Store();
    failingStore.complete = async () => {
      throw new Error('synthetic completion failure');
    };

    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()),
      },
      { ...env, PHASE02_STORE: failingStore },
    );

    expect(response.status).toBe(500);
    expect(await jsonError(response)).toEqual({
      error: { code: 'PROCESSING_FAILED' },
    });
  });

  it('routes /help locally', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update('private', 12345, '/help')),
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9001,
      processing: 'completed',
      result: {
        kind: 'command',
        command: 'help',
        chatId: 12345,
        userId: 12345,
      },
    });
  });

  it('reports an unsupported command safely', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update('private', 12345, '/unsupported')),
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9001,
      processing: 'completed',
      result: {
        kind: 'unsupported',
        reason: 'unsupported-command',
        chatId: 12345,
        userId: 12345,
      },
    });
  });

  it('reports a non-command message safely', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update('private', 12345, 'hello')),
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9001,
      processing: 'completed',
      result: {
        kind: 'unsupported',
        reason: 'non-command-message',
        chatId: 12345,
        userId: 12345,
      },
    });
  });

  it('routes an allowlisted private callback through grammY locally', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate()),
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9002,
      processing: 'completed',
      result: {
        kind: 'callback',
        callbackData: 'menu:help',
        chatId: 12345,
        userId: 12345,
      },
    });
  });

  it('reports an unsupported callback data value safely', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ data: 'menu:unknown' })),
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9002,
      processing: 'completed',
      result: {
        kind: 'unsupported',
        reason: 'unsupported-callback',
        chatId: 12345,
        userId: 12345,
      },
    });
  });

  it('rejects missing callback chat with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ includeChat: false })),
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects a callback from a foreign owner with a 403 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ fromId: 55555 })),
      },
      env,
    );

    expect(response.status).toBe(403);
    expect(await jsonError(response)).toEqual({
      error: { code: 'FORBIDDEN' },
    });
  });

  it('rejects a cross-chat callback with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ chatId: 55555 })),
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects a callback from a group chat with a 403 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ chatType: 'group' })),
      },
      env,
    );

    expect(response.status).toBe(403);
    expect(await jsonError(response)).toEqual({
      error: { code: 'FORBIDDEN' },
    });
  });

  it('rejects oversized callback data with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ data: 'x'.repeat(65) })),
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects empty callback data with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(callbackUpdate({ data: '' })),
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects an unsupported non-message update with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify({
          update_id: 9001,
          inline_query: {
            id: 'synthetic-inline-query',
            from: {
              id: 12345,
              is_bot: false,
              first_name: 'Synthetic Owner',
            },
            query: 'synthetic',
            offset: '',
          },
        }),
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects a wrong-length webhook secret', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': 'short',
        },
        body: JSON.stringify(update()),
      },
      env,
    );

    expect(response.status).toBe(401);
    expect(await jsonError(response)).toEqual({
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('rejects a request with no webhook secret header', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify(update()),
      },
      env,
    );

    expect(response.status).toBe(401);
    expect(await jsonError(response)).toEqual({
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('rejects a same-length incorrect webhook secret', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': 'x'.repeat(
            env.TELEGRAM_WEBHOOK_SECRET.length,
          ),
        },
        body: JSON.stringify(update()),
      },
      env,
    );

    expect(response.status).toBe(401);
    expect(await jsonError(response)).toEqual({
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('uses the runtime timing-safe comparator when available', async () => {
    const subtle = crypto.subtle as SubtleCrypto & {
      timingSafeEqual?: (
        a: ArrayBuffer | ArrayBufferView,
        b: ArrayBuffer | ArrayBufferView,
      ) => boolean;
    };
    const original = Object.getOwnPropertyDescriptor(subtle, 'timingSafeEqual');
    let calls = 0;
    Object.defineProperty(subtle, 'timingSafeEqual', {
      configurable: true,
      value: () => {
        calls += 1;
        return true;
      },
    });

    try {
      const response = await app.request(
        '/telegram/webhook',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
          },
          body: JSON.stringify(update()),
        },
        env,
      );

      expect(response.status).toBe(200);
      expect(calls).toBe(1);
    } finally {
      if (original) {
        Object.defineProperty(subtle, 'timingSafeEqual', original);
      } else {
        delete (subtle as { timingSafeEqual?: unknown }).timingSafeEqual;
      }
    }
  });

  it('rejects a private update from a user outside the owner allowlist', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update('private', 55555)),
      },
      env,
    );

    expect(response.status).toBe(403);
  });

  it('rejects updates from group chats', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update('group')),
      },
      env,
    );

    expect(response.status).toBe(403);
  });

  it('rejects a valid JSON body over 64 KiB when Content-Length is absent', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode(JSON.stringify(update()) + ' '.repeat(maxBodyBytes)),
        );
        controller.close();
      },
    });
    const request = streamRequest(body);

    expect(request.headers.get('content-length')).toBeNull();

    const response = await app.fetch(request, env);

    expect(response.status).toBe(413);
    expect(await jsonError(response)).toEqual({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds 64 KiB',
      },
    });
  });

  it('rejects malformed JSON with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: '{',
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects a missing message sender with a 400 error', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify({
          update_id: 9001,
          message: { chat: { id: 12345, type: 'private' } },
        }),
      },
      env,
    );

    expect(response.status).toBe(400);
    expect(await jsonError(response)).toEqual({
      error: { code: 'INVALID_UPDATE' },
    });
  });

  it('rejects a wrong secret before applying the body limit', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': 'wrong-secret',
        },
        body: JSON.stringify(update()) + ' '.repeat(maxBodyBytes),
      },
      env,
    );

    expect(response.status).toBe(401);
    expect(await jsonError(response)).toEqual({
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('rejects missing configuration before applying the body limit', async () => {
    const response = await app.request(
      '/telegram/webhook',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-telegram-bot-api-secret-token': env.TELEGRAM_WEBHOOK_SECRET,
        },
        body: JSON.stringify(update()) + ' '.repeat(maxBodyBytes),
      },
      {},
    );

    expect(response.status).toBe(503);
    expect(await jsonError(response)).toEqual({
      error: { code: 'NOT_CONFIGURED' },
    });
  });
});

import { Bot, type ApiClientOptions, type Context } from 'grammy';
import type { BotFullInfo, Update } from 'grammy/types';

export type LocalCommand = 'start' | 'help';

export type LocalUnsupportedReason =
  | 'unsupported-command'
  | 'non-command-message'
  | 'unsupported-callback'
  | 'no-local-handler';

export const ALLOWED_CALLBACK_DATA = ['menu:help'] as const;
export type LocalCallbackData = (typeof ALLOWED_CALLBACK_DATA)[number];
const allowedCallbackData = new Set<string>(ALLOWED_CALLBACK_DATA);

export function isAllowedCallbackData(
  data: string,
): data is LocalCallbackData {
  return allowedCallbackData.has(data);
}

export type LocalIntent =
  | {
      readonly kind: 'command';
      readonly command: LocalCommand;
      readonly chatId: number;
      readonly userId: number;
    }
  | {
      readonly kind: 'callback';
      readonly callbackData: LocalCallbackData;
      readonly chatId: number;
      readonly userId: number;
    }
  | {
      readonly kind: 'unsupported';
      readonly reason: LocalUnsupportedReason;
      readonly chatId: number;
      readonly userId: number;
    };

export type LocalIntentSink = (intent: LocalIntent) => void;

export const SYNTHETIC_BOT_ID = 9001;

const SYNTHETIC_TOKEN = '0:synthetic-local-token';

const TELEGRAM_API_DISABLED = (() => {
  throw new Error('Telegram API calls are disabled in local synthetic mode');
}) as unknown as NonNullable<ApiClientOptions['fetch']>;

const SYNTHETIC_BOT_INFO = {
  id: SYNTHETIC_BOT_ID,
  is_bot: true,
  first_name: 'Synthetic Career Bot',
  username: 'synthetic_career_bot',
  can_join_groups: false,
  can_read_all_group_messages: false,
  supports_guest_queries: false,
  supports_inline_queries: false,
  needs_inline_query_location: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
  has_topic_sidebar: false,
  can_manage_bots: false,
  supports_join_request_queries: false,
} satisfies BotFullInfo;

function localIdentity(
  ctx: Context,
): { chatId: number; userId: number } | null {
  const chatId = ctx.chat?.id;
  const userId = ctx.from?.id;
  if (
    typeof chatId !== 'number' ||
    typeof userId !== 'number' ||
    !Number.isSafeInteger(chatId) ||
    !Number.isSafeInteger(userId)
  ) {
    return null;
  }

  return { chatId, userId };
}

function emitCommand(
  ctx: Context,
  command: LocalCommand,
  onIntent: LocalIntentSink,
): void {
  const identity = localIdentity(ctx);
  if (!identity) {
    return;
  }

  onIntent({ kind: 'command', command, ...identity });
}

function emitUnsupported(
  ctx: Context,
  reason: LocalUnsupportedReason,
  onIntent: LocalIntentSink,
): void {
  const identity = localIdentity(ctx);
  if (!identity) {
    return;
  }

  onIntent({ kind: 'unsupported', reason, ...identity });
}

function emitCallback(
  ctx: Context,
  callbackData: LocalCallbackData,
  onIntent: LocalIntentSink,
): void {
  const chatId = ctx.callbackQuery?.message?.chat?.id;
  const userId = ctx.callbackQuery?.from?.id;
  if (
    typeof chatId !== 'number' ||
    typeof userId !== 'number' ||
    !Number.isSafeInteger(chatId) ||
    !Number.isSafeInteger(userId)
  ) {
    return;
  }

  onIntent({ kind: 'callback', callbackData, chatId, userId });
}

/**
 * Creates a local-only grammY bot with a synthetic identity. It never starts
 * long polling or calls the Telegram Bot API; handlers only report local intent.
 */
export function createLocalBot(onIntent: LocalIntentSink): Bot {
  const bot = new Bot(SYNTHETIC_TOKEN, {
    botInfo: SYNTHETIC_BOT_INFO,
    client: { fetch: TELEGRAM_API_DISABLED },
  });

  bot.command('start', (ctx) => emitCommand(ctx, 'start', onIntent));
  bot.command('help', (ctx) => emitCommand(ctx, 'help', onIntent));
  bot.on('message', (ctx) =>
    emitUnsupported(
      ctx,
      ctx.message.text?.startsWith('/')
        ? 'unsupported-command'
        : 'non-command-message',
      onIntent,
    ),
  );
  bot.callbackQuery('menu:help', (ctx) =>
    emitCallback(ctx, 'menu:help', onIntent),
  );
  bot.on('callback_query', (ctx) =>
    emitUnsupported(ctx, 'unsupported-callback', onIntent),
  );

  return bot;
}

export async function processLocalUpdate(
  update: Update,
): Promise<LocalIntent | null> {
  let intent: LocalIntent | null = null;
  const bot = createLocalBot((value) => {
    intent = value;
  });

  await bot.handleUpdate(update);

  return intent;
}

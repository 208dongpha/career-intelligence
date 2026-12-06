import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import {
  applyPhase02Migrations,
  assertPhase02TestDatabaseConnection,
  createPhase02TestPool,
  resetPhase02Schema,
  resolvePhase02TestDatabaseLabel,
  UnsafePhase02TestDatabaseError,
  validatePhase02TestDatabaseUrl,
} from '../../../db/phase02-test-harness';
import { PostgresPhase02Store } from '../../../db/postgres-phase02-store';
import app from '../src/index';
import {
  Phase02Service,
  TenantAccessError,
  type Phase02Store,
} from '../src/phase02';

const botId = 9001;
const ownerId = 12345;

const pool = createPhase02TestPool();

describe('Phase 02 test database safety', () => {
  const invalidTargets = [
    [
      'non-dedicated database name',
      'postgres://postgres:synthetic_test_password@127.0.0.1:55432/postgres',
    ],
    [
      'remote host',
      'postgres://postgres@db.example.com:5432/career_intelligence_test',
    ],
    [
      'query parameter',
      'postgres://postgres@127.0.0.1:55432/career_intelligence_test?host=example.com',
    ],
  ] as const;

  it.each(invalidTargets)(
    'rejects %s before opening a connection',
    (_label, url) => {
      let error: unknown;
      try {
        validatePhase02TestDatabaseUrl(url);
      } catch (caught) {
        error = caught;
      }

      expect(error).toBeInstanceOf(UnsafePhase02TestDatabaseError);
      expect((error as Error).message).not.toContain('postgres://');
      expect((error as Error).message).not.toContain(
        'synthetic_test_password',
      );
    },
  );

  it('accepts only the dedicated local target and returns a credential-free label', () => {
    const label = validatePhase02TestDatabaseUrl(
      'postgres://postgres:synthetic_test_password@127.0.0.1:55432/career_intelligence_test',
    );

    expect(label).toBe('career_intelligence_test@127.0.0.1:55432');
    expect(label).not.toContain('synthetic_test_password');
    expect(
      resolvePhase02TestDatabaseLabel({
        PHASE02_TEST_DATABASE_URL:
          'postgres://postgres@localhost:55432/career_intelligence_test',
      }),
    ).toBe('career_intelligence_test@localhost:55432');
  });

  it('ignores generic DATABASE_URL', () => {
    expect(
      resolvePhase02TestDatabaseLabel({
        DATABASE_URL: 'postgres://postgres@127.0.0.1:55432/postgres',
      }),
    ).toBe('career_intelligence_test@127.0.0.1:55432');
  });

  it('refuses destructive reset when the connected database is not dedicated', async () => {
    const calls: string[] = [];
    const fakePool = {
      query: async (sql: string) => {
        calls.push(sql);
        if (sql.includes('current_database')) {
          return { rows: [{ current_database: 'postgres' }] };
        }
        throw new Error('destructive SQL must not run');
      },
    } as unknown as Pool;

    await expect(resetPhase02Schema(fakePool)).rejects.toBeInstanceOf(
      UnsafePhase02TestDatabaseError,
    );
    expect(calls.some((sql) => /drop\s+schema/i.test(sql))).toBe(false);
  });
});

function makeService(
  store: Phase02Store = new PostgresPhase02Store(pool),
  options: { leaseMs?: number; maxAttempts?: number } = {},
): Phase02Service {
  return new Phase02Service(store, botId, options);
}

function webhookUpdate(updateId: number, userId = ownerId, text = '/start') {
  const command = text.split(' ')[0];
  return {
    update_id: updateId,
    message: {
      message_id: updateId,
      date: 1767225600,
      chat: {
        id: userId,
        type: 'private',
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
}

async function postWebhook(
  body: unknown,
  env: Record<string, unknown>,
  secret: string | null = 'synthetic-test-secret',
) {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };
  if (secret !== null) {
    headers['x-telegram-bot-api-secret-token'] = secret;
  }
  return app.request(
    '/telegram/webhook',
    {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    },
    env,
  );
}

async function countRows(table: string): Promise<number> {
  const result = await pool.query<{ count: number }>(
    `select count(*)::int as count from app.${table}`,
  );
  return result.rows[0].count;
}

describe('Phase 02 PostgreSQL integration', () => {
  beforeAll(async () => {
    await assertPhase02TestDatabaseConnection(pool);
    await resetPhase02Schema(pool);
    await applyPhase02Migrations(pool);
  });

  beforeEach(async () => {
    await pool.query('truncate app.users cascade');
  });

  afterAll(async () => {
    await pool.end();
  });

  it('replays the migration without dropping or recreating data', async () => {
    await applyPhase02Migrations(pool);
    const inserted = await pool.query<{ id: string }>(
      'insert into app.users default values returning id',
    );
    await applyPhase02Migrations(pool);

    const persisted = await pool.query<{ id: string }>(
      'select id from app.users where id = $1',
      [inserted.rows[0].id],
    );
    expect(persisted.rows[0]?.id).toBe(inserted.rows[0].id);

    const tables = await pool.query<{ table_name: string }>(
      `select table_name from information_schema.tables
       where table_schema = 'app' order by table_name`,
    );
    expect(tables.rows.map((row) => row.table_name)).toEqual([
      'telegram_subjects',
      'update_claims',
      'user_settings',
      'users',
    ]);
  });

  it('scopes a Telegram subject to the bot and reuses its internal UUID', async () => {
    const service = makeService();
    const first = await service.resolveIdentity(ownerId);
    const second = await service.resolveIdentity(ownerId);
    const otherBot = new Phase02Service(new PostgresPhase02Store(pool), 9002);
    const other = await otherBot.resolveIdentity(ownerId);

    expect(first.userId).toBe(second.userId);
    expect(other.userId).not.toBe(first.userId);
    expect(await countRows('users')).toBe(2);
    expect(await countRows('telegram_subjects')).toBe(2);

    await expect(
      pool.query(
        `insert into app.telegram_subjects
           (bot_id, telegram_user_id, user_id)
         values ($1, $2, $3)`,
        [botId, ownerId, first.userId],
      ),
    ).rejects.toMatchObject({ code: '23505' });

    await expect(
      pool.query(
        `insert into app.telegram_subjects
           (bot_id, telegram_user_id, user_id)
         values ($1, $2, $3)`,
        [botId, 54321, first.userId],
      ),
    ).rejects.toMatchObject({ code: '23505' });
  });

  it('persists settings and onboarding across a store restart', async () => {
    const firstService = makeService();
    const identity = await firstService.resolveIdentity(ownerId);

    await firstService.startOnboarding(identity.userId, identity.userId);
    await firstService.advanceOnboarding(
      identity.userId,
      identity.userId,
      'locale',
    );
    await firstService.skipOnboarding(identity.userId, identity.userId);
    const resumedOnboarding = await firstService.startOnboarding(
      identity.userId,
      identity.userId,
    );
    expect(resumedOnboarding.onboardingStatus).toBe('in_progress');
    expect(resumedOnboarding.onboardingStep).toBe('locale');
    await firstService.updateSettings(identity.userId, identity.userId, {
      locale: 'vi',
      preferences: { role: 'AI Engineer' },
    });
    await firstService.updateSettings(identity.userId, identity.userId, {
      preferences: { location: 'Ho Chi Minh City' },
    });

    const restarted = makeService();
    const resumed = await restarted.resolveIdentity(ownerId);
    expect(resumed.userId).toBe(identity.userId);
    expect(resumed.settings.locale).toBe('vi');
    expect(resumed.settings.onboardingStatus).toBe('in_progress');
    expect(resumed.settings.onboardingStep).toBe('locale');
    expect(resumed.settings.preferences).toEqual({
      role: 'AI Engineer',
      location: 'Ho Chi Minh City',
    });
  });

  it('denies cross-user reads, writes and deletion in PostgreSQL', async () => {
    const service = makeService();
    const first = await service.resolveIdentity(ownerId);
    const second = await service.resolveIdentity(54321);

    await expect(
      service.getSettings(first.userId, second.userId),
    ).rejects.toBeInstanceOf(TenantAccessError);
    await expect(
      service.updateSettings(first.userId, second.userId, { locale: 'vi' }),
    ).rejects.toBeInstanceOf(TenantAccessError);
    await expect(
      service.deleteUser(first.userId, second.userId),
    ).rejects.toBeInstanceOf(TenantAccessError);

    const secondSettings = await service.getSettings(
      second.userId,
      second.userId,
    );
    expect(secondSettings.locale).toBe('en');
    expect(await countRows('users')).toBe(2);
  });

  it('deletes the user, subject, settings and claims together', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(ownerId);

    await service.updateSettings(identity.userId, identity.userId, {
      preferences: { role: 'Data Engineer' },
    });
    const claim = await service.claimUpdate(identity.userId, 9301);
    expect(claim.decision).toBe('process');
    if (claim.decision !== 'process') return;
    expect(
      await service.completeUpdate(
        identity.userId,
        9301,
        claim.claim.leaseToken,
      ),
    ).toBe(true);

    expect(await service.deleteUser(identity.userId, identity.userId)).toBe(
      true,
    );
    expect(await service.deleteUser(identity.userId, identity.userId)).toBe(
      false,
    );
    expect(await countRows('users')).toBe(0);
    expect(await countRows('telegram_subjects')).toBe(0);
    expect(await countRows('user_settings')).toBe(0);
    expect(await countRows('update_claims')).toBe(0);

    const fresh = await service.resolveIdentity(ownerId);
    expect(fresh.userId).not.toBe(identity.userId);
    expect(fresh.settings.onboardingStatus).toBe('pending');
  });

  it('allows exactly one concurrent claim for the same update', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(ownerId);

    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        service.claimUpdate(identity.userId, 9302),
      ),
    );
    expect(
      results.filter((result) => result.decision === 'process'),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.decision === 'in-progress'),
    ).toHaveLength(5);

    const winner = results.find((result) => result.decision === 'process');
    if (winner?.decision !== 'process') return;
    expect(
      await service.completeUpdate(
        identity.userId,
        9302,
        winner.claim.leaseToken,
      ),
    ).toBe(true);
    expect((await service.claimUpdate(identity.userId, 9302)).decision).toBe(
      'duplicate',
    );
  });

  it('reclaims an expired lease and stops at the bounded attempt limit', async () => {
    const service = makeService(undefined, {
      leaseMs: 1000,
      maxAttempts: 2,
    });
    const identity = await service.resolveIdentity(ownerId);

    const first = await service.claimUpdate(identity.userId, 9303);
    expect(first.decision).toBe('process');
    if (first.decision !== 'process') return;
    expect((await service.claimUpdate(identity.userId, 9303)).decision).toBe(
      'in-progress',
    );

    await new Promise((resolve) => setTimeout(resolve, 1100));
    const recovered = await service.claimUpdate(identity.userId, 9303);
    expect(recovered.decision).toBe('process');
    if (recovered.decision !== 'process') return;
    expect(recovered.claim.attemptCount).toBe(2);

    expect(
      await service.completeUpdate(
        identity.userId,
        9303,
        first.claim.leaseToken,
      ),
    ).toBe(false);
    expect(
      await service.failUpdate(
        identity.userId,
        9303,
        recovered.claim.leaseToken,
        'synthetic failure',
      ),
    ).toBe(true);
    expect((await service.claimUpdate(identity.userId, 9303)).decision).toBe(
      'failed',
    );

    const persisted = await pool.query<{
      status: string;
      attempt_count: number;
    }>(
      `select status, attempt_count from app.update_claims
       where bot_id = $1 and owner_user_id = $2 and telegram_update_id = $3`,
      [botId, identity.userId, 9303],
    );
    expect(persisted.rows[0]).toEqual({
      status: 'failed',
      attempt_count: 2,
    });
  });

  it('does not resolve an identity before authentication and owner checks', async () => {
    const env = {
      TELEGRAM_WEBHOOK_SECRET: 'synthetic-test-secret',
      TELEGRAM_OWNER_IDS: String(ownerId),
      PHASE02_STORE: new PostgresPhase02Store(pool),
    };

    const unauthorized = await postWebhook(
      webhookUpdate(9401),
      env,
      'wrong-secret',
    );
    expect(unauthorized.status).toBe(401);

    const forbidden = await postWebhook(webhookUpdate(9402, 99999), env);
    expect(forbidden.status).toBe(403);

    expect(await countRows('users')).toBe(0);
    expect(await countRows('telegram_subjects')).toBe(0);
    expect(await countRows('update_claims')).toBe(0);
  });

  it('completes one webhook update and acknowledges a duplicate without reprocessing', async () => {
    const store = new PostgresPhase02Store(pool);
    const env = {
      TELEGRAM_WEBHOOK_SECRET: 'synthetic-test-secret',
      TELEGRAM_OWNER_IDS: String(ownerId),
      PHASE02_STORE: store,
    };
    const body = webhookUpdate(9403);

    const first = await postWebhook(body, env);
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9403,
      processing: 'completed',
      result: {
        kind: 'command',
        command: 'start',
        chatId: ownerId,
        userId: ownerId,
      },
    });

    const identity = await store.resolveUser(botId, ownerId);
    const settingsAfterFirst = await store.getSettings(identity.userId);
    expect(settingsAfterFirst?.onboardingStatus).toBe('in_progress');

    const duplicate = await postWebhook(body, env);
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toEqual({
      accepted: true,
      mode: 'local-synthetic',
      update_id: 9403,
      processing: 'duplicate-completed',
    });

    const claim = await pool.query<{
      status: string;
      attempt_count: number;
    }>(
      `select status, attempt_count from app.update_claims
       where bot_id = $1 and owner_user_id = $2 and telegram_update_id = $3`,
      [botId, identity.userId, 9403],
    );
    expect(claim.rows[0]).toEqual({ status: 'completed', attempt_count: 1 });
    const settingsAfterDuplicate = await store.getSettings(identity.userId);
    expect(settingsAfterDuplicate?.updatedAt).toBe(
      settingsAfterFirst?.updatedAt,
    );
  });

  it('rejects an in-progress update and a failed claim without success', async () => {
    const store = new PostgresPhase02Store(pool);
    const env = {
      TELEGRAM_WEBHOOK_SECRET: 'synthetic-test-secret',
      TELEGRAM_OWNER_IDS: String(ownerId),
      PHASE02_STORE: store,
    };
    const identity = await store.resolveUser(botId, ownerId);

    await store.claim(
      { botId, ownerId: identity.userId, updateId: 9404 },
      { leaseMs: 30_000, maxAttempts: 3 },
    );
    const inProgress = await postWebhook(webhookUpdate(9404), env);
    expect(inProgress.status).toBe(409);
    expect(await inProgress.json()).toEqual({
      error: { code: 'UPDATE_IN_PROGRESS' },
    });

    const key = { botId, ownerId: identity.userId, updateId: 9405 };
    for (let attempt = 0; attempt < 3; attempt++) {
      const claim = await store.claim(key, {
        leaseMs: 30_000,
        maxAttempts: 3,
      });
      expect(claim.status).toBe('claimed');
      if (claim.status !== 'claimed') return;
      await store.fail(key, claim.leaseToken, 'synthetic failure');
    }

    const failed = await postWebhook(webhookUpdate(9405), env);
    expect(failed.status).toBe(503);
    expect(await failed.json()).toEqual({
      error: { code: 'CLAIM_FAILED' },
    });
  });

  it('fails closed when no Phase 02 store is configured', async () => {
    const response = await postWebhook(webhookUpdate(9406), {
      TELEGRAM_WEBHOOK_SECRET: 'synthetic-test-secret',
      TELEGRAM_OWNER_IDS: String(ownerId),
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: { code: 'DATABASE_NOT_CONFIGURED' },
    });
  });
});

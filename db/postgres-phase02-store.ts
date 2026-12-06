import type { Pool, PoolClient } from 'pg';
import type {
  OnboardingStatus,
  OnboardingStep,
  Phase02Store,
  ResolvedIdentity,
  SettingsPatch,
  UserSettings,
} from '../apps/worker/src/phase02';
import type {
  UpdateClaimOptions,
  UpdateClaimResult,
  UpdateIdempotencyKey,
} from '../apps/worker/src/update-idempotency';

type SettingsRow = {
  user_id: string;
  locale: 'en' | 'vi';
  onboarding_status: OnboardingStatus;
  onboarding_step: OnboardingStep;
  preferences: Record<string, unknown>;
  updated_at: Date;
};

type ClaimRow = {
  status: 'processing' | 'completed' | 'failed';
  attempt_count: number;
  lease_expires_at: Date;
  lease_token: string;
  last_error: string | null;
  lease_active: boolean;
};

function toSettings(row: SettingsRow): UserSettings {
  return {
    userId: row.user_id,
    locale: row.locale,
    onboardingStatus: row.onboarding_status,
    onboardingStep: row.onboarding_step,
    preferences: row.preferences,
    updatedAt: row.updated_at.toISOString(),
  };
}

export class PostgresPhase02Store implements Phase02Store {
  constructor(private readonly pool: Pool) {}

  async resolveUser(
    botId: number,
    telegramUserId: number,
  ): Promise<ResolvedIdentity> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      await client.query(
        'select pg_advisory_xact_lock(hashtext($1), hashtext($2))',
        ['phase02-identity', `${botId}:${telegramUserId}`],
      );

      const existing = await client.query<{ user_id: string }>(
        `select user_id from app.telegram_subjects
         where bot_id = $1 and telegram_user_id = $2`,
        [botId, telegramUserId],
      );

      let userId = existing.rows[0]?.user_id;
      if (!userId) {
        const inserted = await client.query<{ id: string }>(
          'insert into app.users default values returning id',
        );
        userId = inserted.rows[0].id;
        await client.query(
          `insert into app.telegram_subjects
             (bot_id, telegram_user_id, user_id)
           values ($1, $2, $3)`,
          [botId, telegramUserId, userId],
        );
      }

      await client.query(
        `insert into app.user_settings (user_id)
         values ($1)
         on conflict (user_id) do nothing`,
        [userId],
      );

      const settings = await this.selectSettings(client, userId);
      await client.query('commit');
      return { userId, settings };
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  async getSettings(userId: string): Promise<UserSettings | null> {
    const result = await this.pool.query<SettingsRow>(
      'select * from app.user_settings where user_id = $1',
      [userId],
    );
    return result.rows[0] ? toSettings(result.rows[0]) : null;
  }

  async updateSettings(
    userId: string,
    patch: SettingsPatch,
  ): Promise<UserSettings> {
    const result = await this.pool.query<SettingsRow>(
      `update app.user_settings
       set locale = coalesce($2, locale),
           preferences = preferences || $3::jsonb,
           updated_at = now()
       where user_id = $1
       returning *`,
      [userId, patch.locale ?? null, JSON.stringify(patch.preferences ?? {})],
    );
    if (!result.rows[0]) {
      throw new Error('Settings not found');
    }
    return toSettings(result.rows[0]);
  }

  async setOnboarding(
    userId: string,
    status: OnboardingStatus,
    step: OnboardingStep,
  ): Promise<UserSettings> {
    const result = await this.pool.query<SettingsRow>(
      `update app.user_settings
       set onboarding_status = $2,
           onboarding_step = $3,
           updated_at = now()
       where user_id = $1
       returning *`,
      [userId, status, step],
    );
    if (!result.rows[0]) {
      throw new Error('Settings not found');
    }
    return toSettings(result.rows[0]);
  }

  async deleteUser(userId: string): Promise<boolean> {
    const result = await this.pool.query(
      'delete from app.users where id = $1',
      [userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async claim(
    key: UpdateIdempotencyKey,
    options: UpdateClaimOptions,
  ): Promise<UpdateClaimResult> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      await client.query(
        'select pg_advisory_xact_lock(hashtext($1), hashtext($2))',
        [
          'phase02-claim',
          `${key.botId}:${key.ownerId}:${key.updateId}`,
        ],
      );

      const existing = await client.query<ClaimRow>(
        `select status, attempt_count, lease_expires_at, lease_token,
                last_error, (lease_expires_at > now()) as lease_active
         from app.update_claims
         where bot_id = $1 and owner_user_id = $2 and telegram_update_id = $3
         for update`,
        [key.botId, key.ownerId, key.updateId],
      );

      const row = existing.rows[0];
      if (!row) {
        const inserted = await client.query<{
          attempt_count: number;
          lease_expires_at: Date;
          lease_token: string;
        }>(
          `insert into app.update_claims
             (bot_id, owner_user_id, telegram_update_id, status,
              attempt_count, lease_expires_at)
           values ($1, $2, $3, 'processing', 1,
                   now() + ($4::int * interval '1 millisecond'))
           returning attempt_count, lease_expires_at, lease_token`,
          [key.botId, key.ownerId, key.updateId, options.leaseMs],
        );
        await client.query('commit');
        return {
          status: 'claimed',
          leaseToken: inserted.rows[0].lease_token,
          attemptCount: inserted.rows[0].attempt_count,
          leaseExpiresAt: inserted.rows[0].lease_expires_at.toISOString(),
        };
      }

      if (row.status === 'completed') {
        await client.query('commit');
        return { status: 'duplicate' };
      }

      if (row.status === 'processing' && row.lease_active) {
        await client.query('commit');
        return {
          status: 'in-progress',
          attemptCount: row.attempt_count,
          leaseExpiresAt: row.lease_expires_at.toISOString(),
        };
      }

      if (row.attempt_count >= options.maxAttempts) {
        await client.query(
          `update app.update_claims
           set status = 'failed', last_error = 'maximum attempts reached',
               updated_at = now()
           where bot_id = $1 and owner_user_id = $2
             and telegram_update_id = $3`,
          [key.botId, key.ownerId, key.updateId],
        );
        await client.query('commit');
        return {
          status: 'failed',
          attemptCount: row.attempt_count,
          lastError: 'maximum attempts reached',
        };
      }

      const reclaimed = await client.query<{
        attempt_count: number;
        lease_expires_at: Date;
        lease_token: string;
      }>(
        `update app.update_claims
         set status = 'processing',
             attempt_count = attempt_count + 1,
             lease_token = gen_random_uuid(),
             lease_expires_at = now() + ($4::int * interval '1 millisecond'),
             last_error = null,
             updated_at = now()
         where bot_id = $1 and owner_user_id = $2 and telegram_update_id = $3
         returning attempt_count, lease_expires_at, lease_token`,
        [key.botId, key.ownerId, key.updateId, options.leaseMs],
      );
      await client.query('commit');
      return {
        status: 'claimed',
        leaseToken: reclaimed.rows[0].lease_token,
        attemptCount: reclaimed.rows[0].attempt_count,
        leaseExpiresAt: reclaimed.rows[0].lease_expires_at.toISOString(),
      };
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  async complete(
    key: UpdateIdempotencyKey,
    leaseToken: string,
  ): Promise<boolean> {
    const result = await this.pool.query(
      `update app.update_claims
       set status = 'completed', completed_at = now(), updated_at = now(),
           lease_expires_at = now()
       where bot_id = $1 and owner_user_id = $2 and telegram_update_id = $3
         and lease_token = $4 and status = 'processing'`,
      [key.botId, key.ownerId, key.updateId, leaseToken],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async fail(
    key: UpdateIdempotencyKey,
    leaseToken: string,
    error: string,
  ): Promise<boolean> {
    const result = await this.pool.query(
      `update app.update_claims
       set status = 'failed', last_error = left($5, 200), updated_at = now(),
           lease_expires_at = now()
       where bot_id = $1 and owner_user_id = $2 and telegram_update_id = $3
         and lease_token = $4 and status = 'processing'`,
      [key.botId, key.ownerId, key.updateId, leaseToken, error],
    );
    return (result.rowCount ?? 0) > 0;
  }

  private async selectSettings(
    client: PoolClient,
    userId: string,
  ): Promise<UserSettings> {
    const result = await client.query<SettingsRow>(
      'select * from app.user_settings where user_id = $1',
      [userId],
    );
    if (!result.rows[0]) {
      throw new Error('Settings not found');
    }
    return toSettings(result.rows[0]);
  }
}

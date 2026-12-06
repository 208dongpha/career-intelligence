import { describe, expect, it } from 'vitest';
import {
  claimUpdateForProcessing,
  type UpdateClaimOptions,
  type UpdateClaimResult,
  type UpdateIdempotencyKey,
  type UpdateIdempotencyStore,
} from '../src/update-idempotency';

// Test double only: this in-memory store does not model durable storage,
// process restart, database leases or production deduplication.
class SyntheticInMemoryStore implements UpdateIdempotencyStore {
  private readonly claims = new Map<
    string,
    { status: 'processing' | 'completed'; token: string }
  >();

  constructor(
    private readonly behavior: 'normal' | 'throw' | 'invalid' | 'failed' =
      'normal',
  ) {}

  async claim(
    key: UpdateIdempotencyKey,
    _options: UpdateClaimOptions,
  ): Promise<UpdateClaimResult> {
    if (this.behavior === 'throw') {
      throw new Error('synthetic store unavailable');
    }
    if (this.behavior === 'invalid') {
      return { status: 'unknown' } as unknown as UpdateClaimResult;
    }
    if (this.behavior === 'failed') {
      return {
        status: 'failed',
        attemptCount: 3,
        lastError: 'maximum attempts reached',
      };
    }

    const id = `${key.botId}:${key.ownerId}:${key.updateId}`;
    const existing = this.claims.get(id);
    if (existing?.status === 'completed') {
      return { status: 'duplicate' };
    }
    if (existing) {
      return {
        status: 'in-progress',
        attemptCount: 1,
        leaseExpiresAt: new Date(Date.now() + 30_000).toISOString(),
      };
    }

    const token = crypto.randomUUID();
    this.claims.set(id, { status: 'processing', token });
    return {
      status: 'claimed',
      leaseToken: token,
      attemptCount: 1,
      leaseExpiresAt: new Date(Date.now() + 30_000).toISOString(),
    };
  }

  async complete(
    key: UpdateIdempotencyKey,
    leaseToken: string,
  ): Promise<boolean> {
    const id = `${key.botId}:${key.ownerId}:${key.updateId}`;
    const existing = this.claims.get(id);
    if (!existing || existing.token !== leaseToken) {
      return false;
    }
    existing.status = 'completed';
    return true;
  }

  async fail(
    key: UpdateIdempotencyKey,
    leaseToken: string,
    _error: string,
  ): Promise<boolean> {
    const id = `${key.botId}:${key.ownerId}:${key.updateId}`;
    return this.claims.get(id)?.token === leaseToken;
  }
}

const options: UpdateClaimOptions = { leaseMs: 30_000, maxAttempts: 3 };

const makeKey = (
  updateId = 100,
  ownerId = '11111111-1111-4111-8111-111111111111',
  botId = 9001,
): UpdateIdempotencyKey => ({ botId, ownerId, updateId });

describe('synthetic update idempotency policy', () => {
  it('claims the first update for processing with a lease token', async () => {
    const store = new SyntheticInMemoryStore();
    const key = makeKey();

    const decision = await claimUpdateForProcessing(store, key, options);
    expect(decision.decision).toBe('process');
    if (decision.decision === 'process') {
      expect(decision.key).toEqual(key);
      expect(decision.claim.leaseToken).toBeTruthy();
      expect(decision.claim.attemptCount).toBe(1);
    }
  });

  it('reports a repeated completed update as duplicate', async () => {
    const store = new SyntheticInMemoryStore();
    const key = makeKey(101);

    const first = await claimUpdateForProcessing(store, key, options);
    expect(first.decision).toBe('process');
    if (first.decision !== 'process') return;

    expect(await store.complete(key, first.claim.leaseToken)).toBe(true);
    await expect(
      claimUpdateForProcessing(store, key, options),
    ).resolves.toEqual({ decision: 'duplicate', key });
  });

  it('reports an active lease as in-progress rather than process', async () => {
    const store = new SyntheticInMemoryStore();
    const key = makeKey(102);

    await claimUpdateForProcessing(store, key, options);
    const second = await claimUpdateForProcessing(store, key, options);
    expect(second.decision).toBe('in-progress');
  });

  it('reports a bounded failed claim rather than process', async () => {
    const store = new SyntheticInMemoryStore('failed');
    const key = makeKey(103);

    const decision = await claimUpdateForProcessing(store, key, options);
    expect(decision.decision).toBe('failed');
    if (decision.decision === 'failed') {
      expect(decision.claim.lastError).toBe('maximum attempts reached');
    }
  });

  it('returns unknown rather than process when the store is uncertain', async () => {
    const store = new SyntheticInMemoryStore('invalid');
    const key = makeKey(104);

    await expect(
      claimUpdateForProcessing(store, key, options),
    ).resolves.toEqual({
      decision: 'unknown',
      key,
      reason: 'store-unknown',
    });
  });

  it('returns unknown rather than process when the claim throws', async () => {
    const store = new SyntheticInMemoryStore('throw');
    const key = makeKey(105);

    await expect(
      claimUpdateForProcessing(store, key, options),
    ).resolves.toEqual({
      decision: 'unknown',
      key,
      reason: 'claim-failed',
    });
  });

  it('claims distinct update IDs independently', async () => {
    const store = new SyntheticInMemoryStore();

    expect(
      (await claimUpdateForProcessing(store, makeKey(106), options)).decision,
    ).toBe('process');
    expect(
      (await claimUpdateForProcessing(store, makeKey(107), options)).decision,
    ).toBe('process');
  });

  it('scopes claims by bot and owner as well as update ID', async () => {
    const store = new SyntheticInMemoryStore();

    expect(
      (
        await claimUpdateForProcessing(
          store,
          makeKey(108, '11111111-1111-4111-8111-111111111111', 9001),
          options,
        )
      ).decision,
    ).toBe('process');
    expect(
      (
        await claimUpdateForProcessing(
          store,
          makeKey(108, '22222222-2222-4222-8222-222222222222', 9001),
          options,
        )
      ).decision,
    ).toBe('process');
    expect(
      (
        await claimUpdateForProcessing(
          store,
          makeKey(108, '11111111-1111-4111-8111-111111111111', 9002),
          options,
        )
      ).decision,
    ).toBe('process');
  });
});

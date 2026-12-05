import { describe, expect, it } from 'vitest';
import {
  claimUpdateForProcessing,
  type UpdateClaimResult,
  type UpdateIdempotencyKey,
  type UpdateIdempotencyStore,
} from '../src/update-idempotency';

// Test double only: this in-memory store does not model durable storage,
// process restart, leases or production deduplication.
class SyntheticInMemoryStore implements UpdateIdempotencyStore {
  private readonly claimed = new Set<string>();

  constructor(
    private readonly behavior: 'normal' | 'unknown' | 'throw' = 'normal',
  ) {}

  async claim(key: UpdateIdempotencyKey): Promise<UpdateClaimResult> {
    if (this.behavior === 'throw') {
      throw new Error('synthetic store unavailable');
    }
    if (this.behavior === 'unknown') {
      return { status: 'unknown' };
    }

    const id = `${key.botId}:${key.ownerId}:${key.updateId}`;
    if (this.claimed.has(id)) {
      return { status: 'duplicate' };
    }

    this.claimed.add(id);
    return { status: 'claimed' };
  }
}

const makeKey = (
  updateId = 100,
  ownerId = 12345,
  botId = 9001,
): UpdateIdempotencyKey => ({ botId, ownerId, updateId });

describe('synthetic update idempotency policy', () => {
  it('claims the first update for processing', async () => {
    const store = new SyntheticInMemoryStore();
    const key = makeKey();

    await expect(claimUpdateForProcessing(store, key)).resolves.toEqual({
      decision: 'process',
      key,
    });
  });

  it('reports a repeated update as duplicate', async () => {
    const store = new SyntheticInMemoryStore();
    const key = makeKey(101);

    await expect(claimUpdateForProcessing(store, key)).resolves.toEqual({
      decision: 'process',
      key,
    });
    await expect(claimUpdateForProcessing(store, key)).resolves.toEqual({
      decision: 'duplicate',
      key,
    });
  });

  it('returns unknown rather than process when the store is uncertain', async () => {
    const store = new SyntheticInMemoryStore('unknown');
    const key = makeKey(102);

    await expect(claimUpdateForProcessing(store, key)).resolves.toEqual({
      decision: 'unknown',
      key,
      reason: 'store-unknown',
    });
  });

  it('returns unknown rather than process when the claim throws', async () => {
    const store = new SyntheticInMemoryStore('throw');
    const key = makeKey(103);

    await expect(claimUpdateForProcessing(store, key)).resolves.toEqual({
      decision: 'unknown',
      key,
      reason: 'claim-failed',
    });
  });

  it('claims distinct update IDs independently', async () => {
    const store = new SyntheticInMemoryStore();

    await expect(
      claimUpdateForProcessing(store, makeKey(104)),
    ).resolves.toEqual({
      decision: 'process',
      key: makeKey(104),
    });
    await expect(
      claimUpdateForProcessing(store, makeKey(105)),
    ).resolves.toEqual({
      decision: 'process',
      key: makeKey(105),
    });
  });

  it('scopes claims by bot and owner as well as update ID', async () => {
    const store = new SyntheticInMemoryStore();

    await expect(
      claimUpdateForProcessing(store, makeKey(106, 12345, 9001)),
    ).resolves.toEqual({
      decision: 'process',
      key: makeKey(106, 12345, 9001),
    });
    await expect(
      claimUpdateForProcessing(store, makeKey(106, 54321, 9001)),
    ).resolves.toEqual({
      decision: 'process',
      key: makeKey(106, 54321, 9001),
    });
    await expect(
      claimUpdateForProcessing(store, makeKey(106, 12345, 9002)),
    ).resolves.toEqual({
      decision: 'process',
      key: makeKey(106, 12345, 9002),
    });
  });
});

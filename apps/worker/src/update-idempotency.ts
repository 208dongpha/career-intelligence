export type UpdateIdempotencyKey = {
  readonly botId: number;
  readonly ownerId: number;
  readonly updateId: number;
};

export type UpdateClaimResult =
  | { readonly status: 'claimed' }
  | { readonly status: 'duplicate' }
  | { readonly status: 'unknown' };

export interface UpdateIdempotencyStore {
  /** Phase 02 durable implementations must claim atomically. */
  claim(key: UpdateIdempotencyKey): Promise<UpdateClaimResult>;
}

export type UpdateIdempotencyDecision =
  | { readonly decision: 'process'; readonly key: UpdateIdempotencyKey }
  | { readonly decision: 'duplicate'; readonly key: UpdateIdempotencyKey }
  | {
      readonly decision: 'unknown';
      readonly key: UpdateIdempotencyKey;
      readonly reason: 'store-unknown' | 'claim-failed';
    };

/**
 * Call before any side effect. Only `process` may continue; duplicate and
 * unknown decisions must not be acknowledged as successful processing.
 */
export async function claimUpdateForProcessing(
  store: UpdateIdempotencyStore,
  key: UpdateIdempotencyKey,
): Promise<UpdateIdempotencyDecision> {
  try {
    const result = await store.claim(key);

    if (result.status === 'claimed') {
      return { decision: 'process', key };
    }

    if (result.status === 'duplicate') {
      return { decision: 'duplicate', key };
    }
  } catch {
    return { decision: 'unknown', key, reason: 'claim-failed' };
  }

  return { decision: 'unknown', key, reason: 'store-unknown' };
}

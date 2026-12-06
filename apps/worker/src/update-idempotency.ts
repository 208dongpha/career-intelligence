export type UpdateIdempotencyKey = {
  readonly botId: number;
  /** Internal, backend-derived user UUID; never a Telegram username. */
  readonly ownerId: string;
  readonly updateId: number;
};

export type UpdateClaimOptions = {
  readonly leaseMs: number;
  readonly maxAttempts: number;
};

export type UpdateClaimResult =
  | {
      readonly status: 'claimed';
      readonly leaseToken: string;
      readonly attemptCount: number;
      readonly leaseExpiresAt: string;
    }
  | { readonly status: 'duplicate' }
  | {
      readonly status: 'in-progress';
      readonly attemptCount: number;
      readonly leaseExpiresAt: string;
    }
  | {
      readonly status: 'failed';
      readonly attemptCount?: number;
      readonly lastError?: string;
    };

/**
 * Durable implementations must claim atomically before handler side effects
 * and must fence completion/failure with the lease token returned by `claim`.
 */
export interface UpdateIdempotencyStore {
  claim(
    key: UpdateIdempotencyKey,
    options: UpdateClaimOptions,
  ): Promise<UpdateClaimResult>;
  complete(key: UpdateIdempotencyKey, leaseToken: string): Promise<boolean>;
  fail(
    key: UpdateIdempotencyKey,
    leaseToken: string,
    error: string,
  ): Promise<boolean>;
}

export type UpdateIdempotencyDecision =
  | {
      readonly decision: 'process';
      readonly key: UpdateIdempotencyKey;
      readonly claim: Extract<UpdateClaimResult, { status: 'claimed' }>;
    }
  | { readonly decision: 'duplicate'; readonly key: UpdateIdempotencyKey }
  | {
      readonly decision: 'in-progress';
      readonly key: UpdateIdempotencyKey;
      readonly claim: Extract<UpdateClaimResult, { status: 'in-progress' }>;
    }
  | {
      readonly decision: 'failed';
      readonly key: UpdateIdempotencyKey;
      readonly claim: Extract<UpdateClaimResult, { status: 'failed' }>;
    }
  | {
      readonly decision: 'unknown';
      readonly key: UpdateIdempotencyKey;
      readonly reason: 'store-unknown' | 'claim-failed';
    };

/**
 * Call before handler side effects. Only `process` may continue. Duplicate,
 * in-progress, failed and unknown outcomes must not be acknowledged as
 * successful processing.
 */
export async function claimUpdateForProcessing(
  store: UpdateIdempotencyStore,
  key: UpdateIdempotencyKey,
  options: UpdateClaimOptions,
): Promise<UpdateIdempotencyDecision> {
  try {
    const result = await store.claim(key, options);

    switch (result.status) {
      case 'claimed':
        return { decision: 'process', key, claim: result };
      case 'duplicate':
        return { decision: 'duplicate', key };
      case 'in-progress':
        return { decision: 'in-progress', key, claim: result };
      case 'failed':
        return { decision: 'failed', key, claim: result };
    }
  } catch {
    return { decision: 'unknown', key, reason: 'claim-failed' };
  }

  return { decision: 'unknown', key, reason: 'store-unknown' };
}

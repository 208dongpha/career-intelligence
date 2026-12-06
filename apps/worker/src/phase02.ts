import {
  claimUpdateForProcessing,
  type UpdateClaimOptions,
  type UpdateClaimResult,
  type UpdateIdempotencyDecision,
  type UpdateIdempotencyKey,
  type UpdateIdempotencyStore,
} from './update-idempotency';

export type {
  UpdateClaimResult,
  UpdateIdempotencyDecision,
} from './update-idempotency';

export type Locale = 'en' | 'vi';
export type OnboardingStatus =
  | 'pending'
  | 'in_progress'
  | 'skipped'
  | 'completed';
export type OnboardingStep = 'welcome' | 'locale' | 'preferences' | 'done';

export type UserSettings = {
  readonly userId: string;
  readonly locale: Locale;
  readonly onboardingStatus: OnboardingStatus;
  readonly onboardingStep: OnboardingStep;
  readonly preferences: Readonly<Record<string, unknown>>;
  readonly updatedAt: string;
};

export type ResolvedIdentity = {
  readonly userId: string;
  readonly settings: UserSettings;
};

export type SettingsPatch = {
  readonly locale?: Locale;
  readonly preferences?: Readonly<Record<string, unknown>>;
};

export interface Phase02Store extends UpdateIdempotencyStore {
  resolveUser(botId: number, telegramUserId: number): Promise<ResolvedIdentity>;
  getSettings(userId: string): Promise<UserSettings | null>;
  updateSettings(userId: string, patch: SettingsPatch): Promise<UserSettings>;
  setOnboarding(
    userId: string,
    status: OnboardingStatus,
    step: OnboardingStep,
  ): Promise<UserSettings>;
  deleteUser(userId: string): Promise<boolean>;
}

export class TenantAccessError extends Error {
  constructor() {
    super('Tenant access denied');
    this.name = 'TenantAccessError';
  }
}

type MemoryUser = {
  settings: UserSettings;
};

type MemoryClaim = {
  status: 'processing' | 'completed' | 'failed';
  attemptCount: number;
  leaseExpiresAt: number;
  leaseToken: string;
  lastError?: string;
};

export class InMemoryPhase02Store implements Phase02Store {
  private readonly users = new Map<string, MemoryUser>();
  private readonly subjects = new Map<string, string>();
  private readonly claims = new Map<string, MemoryClaim>();

  reset(): void {
    this.users.clear();
    this.subjects.clear();
    this.claims.clear();
  }

  async resolveUser(
    botId: number,
    telegramUserId: number,
  ): Promise<ResolvedIdentity> {
    const subjectKey = `${botId}:${telegramUserId}`;
    const existingUserId = this.subjects.get(subjectKey);
    if (existingUserId) {
      const user = this.users.get(existingUserId);
      if (user) {
        return { userId: existingUserId, settings: user.settings };
      }
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const settings: UserSettings = {
      userId,
      locale: 'en',
      onboardingStatus: 'pending',
      onboardingStep: 'welcome',
      preferences: {},
      updatedAt: now,
    };
    this.subjects.set(subjectKey, userId);
    this.users.set(userId, { settings });
    return { userId, settings };
  }

  async getSettings(userId: string): Promise<UserSettings | null> {
    return this.users.get(userId)?.settings ?? null;
  }

  async updateSettings(
    userId: string,
    patch: SettingsPatch,
  ): Promise<UserSettings> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const preferences = patch.preferences
      ? { ...user.settings.preferences, ...patch.preferences }
      : user.settings.preferences;
    const settings: UserSettings = {
      ...user.settings,
      locale: patch.locale ?? user.settings.locale,
      preferences,
      updatedAt: new Date().toISOString(),
    };
    user.settings = settings;
    return settings;
  }

  async setOnboarding(
    userId: string,
    status: OnboardingStatus,
    step: OnboardingStep,
  ): Promise<UserSettings> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const settings: UserSettings = {
      ...user.settings,
      onboardingStatus: status,
      onboardingStep: step,
      updatedAt: new Date().toISOString(),
    };
    user.settings = settings;
    return settings;
  }

  async deleteUser(userId: string): Promise<boolean> {
    const existed = this.users.delete(userId);
    for (const [subject, mappedUserId] of this.subjects) {
      if (mappedUserId === userId) {
        this.subjects.delete(subject);
      }
    }
    for (const [claimKey, claim] of this.claims) {
      if (claimKey.includes(`:${userId}:`)) {
        this.claims.delete(claimKey);
      }
    }
    return existed;
  }

  async claim(
    key: UpdateIdempotencyKey,
    options: UpdateClaimOptions,
  ): Promise<UpdateClaimResult> {
    const claimKey = `${key.botId}:${key.ownerId}:${key.updateId}`;
    const now = Date.now();
    const existing = this.claims.get(claimKey);

    if (!existing) {
      const claim: MemoryClaim = {
        status: 'processing',
        attemptCount: 1,
        leaseExpiresAt: now + options.leaseMs,
        leaseToken: crypto.randomUUID(),
      };
      this.claims.set(claimKey, claim);
      return {
        status: 'claimed',
        leaseToken: claim.leaseToken,
        attemptCount: claim.attemptCount,
        leaseExpiresAt: new Date(claim.leaseExpiresAt).toISOString(),
      };
    }

    if (existing.status === 'completed') {
      return { status: 'duplicate' };
    }

    if (existing.status === 'processing' && existing.leaseExpiresAt > now) {
      return {
        status: 'in-progress',
        attemptCount: existing.attemptCount,
        leaseExpiresAt: new Date(existing.leaseExpiresAt).toISOString(),
      };
    }

    if (existing.attemptCount >= options.maxAttempts) {
      existing.status = 'failed';
      existing.lastError = 'maximum attempts reached';
      return {
        status: 'failed',
        attemptCount: existing.attemptCount,
        lastError: existing.lastError,
      };
    }

    existing.status = 'processing';
    existing.attemptCount += 1;
    existing.leaseExpiresAt = now + options.leaseMs;
    existing.leaseToken = crypto.randomUUID();
    existing.lastError = undefined;
    return {
      status: 'claimed',
      leaseToken: existing.leaseToken,
      attemptCount: existing.attemptCount,
      leaseExpiresAt: new Date(existing.leaseExpiresAt).toISOString(),
    };
  }

  async complete(
    key: UpdateIdempotencyKey,
    leaseToken: string,
  ): Promise<boolean> {
    const claim = this.claims.get(
      `${key.botId}:${key.ownerId}:${key.updateId}`,
    );
    if (
      !claim ||
      claim.status !== 'processing' ||
      claim.leaseToken !== leaseToken
    ) {
      return false;
    }
    claim.status = 'completed';
    claim.lastError = undefined;
    return true;
  }

  async fail(
    key: UpdateIdempotencyKey,
    leaseToken: string,
    error: string,
  ): Promise<boolean> {
    const claim = this.claims.get(
      `${key.botId}:${key.ownerId}:${key.updateId}`,
    );
    if (
      !claim ||
      claim.status !== 'processing' ||
      claim.leaseToken !== leaseToken
    ) {
      return false;
    }
    claim.status = 'failed';
    claim.lastError = error.slice(0, 200);
    claim.leaseExpiresAt = Date.now();
    return true;
  }
}

export type Phase02ServiceOptions = {
  readonly leaseMs?: number;
  readonly maxAttempts?: number;
};

export class Phase02Service {
  private readonly leaseMs: number;
  private readonly maxAttempts: number;

  constructor(
    private readonly store: Phase02Store,
    private readonly botId: number,
    options: Phase02ServiceOptions = {},
  ) {
    this.leaseMs = options.leaseMs ?? 30_000;
    this.maxAttempts = options.maxAttempts ?? 3;
  }

  async resolveIdentity(telegramUserId: number): Promise<ResolvedIdentity> {
    return this.store.resolveUser(this.botId, telegramUserId);
  }

  async getSettings(
    actorUserId: string,
    targetUserId: string,
  ): Promise<UserSettings> {
    this.assertOwner(actorUserId, targetUserId);
    const settings = await this.store.getSettings(targetUserId);
    if (!settings) {
      throw new Error('Settings not found');
    }
    return settings;
  }

  async updateSettings(
    actorUserId: string,
    targetUserId: string,
    patch: SettingsPatch,
  ): Promise<UserSettings> {
    this.assertOwner(actorUserId, targetUserId);
    return this.store.updateSettings(targetUserId, patch);
  }

  async startOnboarding(
    actorUserId: string,
    targetUserId: string,
  ): Promise<UserSettings> {
    this.assertOwner(actorUserId, targetUserId);
    const current = await this.getSettings(actorUserId, targetUserId);
    if (
      current.onboardingStatus === 'completed' ||
      current.onboardingStatus === 'in_progress'
    ) {
      return current;
    }
    return this.store.setOnboarding(
      targetUserId,
      'in_progress',
      current.onboardingStep,
    );
  }

  async advanceOnboarding(
    actorUserId: string,
    targetUserId: string,
    step: OnboardingStep,
  ): Promise<UserSettings> {
    this.assertOwner(actorUserId, targetUserId);
    const current = await this.getSettings(actorUserId, targetUserId);
    if (current.onboardingStatus !== 'in_progress') {
      throw new Error('Onboarding is not in progress');
    }
    if (step === 'done') {
      return this.store.setOnboarding(targetUserId, 'completed', 'done');
    }
    return this.store.setOnboarding(targetUserId, 'in_progress', step);
  }

  async skipOnboarding(
    actorUserId: string,
    targetUserId: string,
  ): Promise<UserSettings> {
    this.assertOwner(actorUserId, targetUserId);
    const current = await this.getSettings(actorUserId, targetUserId);
    if (current.onboardingStatus === 'completed') {
      return current;
    }
    return this.store.setOnboarding(
      targetUserId,
      'skipped',
      current.onboardingStep,
    );
  }

  async deleteUser(
    actorUserId: string,
    targetUserId: string,
  ): Promise<boolean> {
    this.assertOwner(actorUserId, targetUserId);
    return this.store.deleteUser(targetUserId);
  }

  async claimUpdate(
    userId: string,
    updateId: number,
  ): Promise<UpdateIdempotencyDecision> {
    return claimUpdateForProcessing(
      this.store,
      { botId: this.botId, ownerId: userId, updateId },
      { leaseMs: this.leaseMs, maxAttempts: this.maxAttempts },
    );
  }

  async completeUpdate(
    userId: string,
    updateId: number,
    leaseToken: string,
  ): Promise<boolean> {
    return this.store.complete(
      { botId: this.botId, ownerId: userId, updateId },
      leaseToken,
    );
  }

  async failUpdate(
    userId: string,
    updateId: number,
    leaseToken: string,
    error: string,
  ): Promise<boolean> {
    return this.store.fail(
      { botId: this.botId, ownerId: userId, updateId },
      leaseToken,
      error,
    );
  }

  private assertOwner(actorUserId: string, targetUserId: string): void {
    if (actorUserId !== targetUserId) {
      throw new TenantAccessError();
    }
  }
}

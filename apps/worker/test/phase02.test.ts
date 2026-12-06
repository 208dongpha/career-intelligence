import { describe, expect, it } from 'vitest';
import {
  InMemoryPhase02Store,
  Phase02Service,
  TenantAccessError,
  type Phase02ServiceOptions,
} from '../src/phase02';

const botId = 9001;

function makeService(options: Phase02ServiceOptions = {}) {
  return new Phase02Service(new InMemoryPhase02Store(), botId, options);
}

describe('Phase 02 local identity and settings', () => {
  it('resolves the same bot-scoped subject to the same internal user', async () => {
    const store = new InMemoryPhase02Store();
    const service = new Phase02Service(store, botId);
    const first = await service.resolveIdentity(12345);
    const second = await service.resolveIdentity(12345);
    const otherUser = await service.resolveIdentity(54321);
    const otherBot = await new Phase02Service(store, 9002).resolveIdentity(
      12345,
    );

    expect(first.userId).toBe(second.userId);
    expect(otherUser.userId).not.toBe(first.userId);
    expect(otherBot.userId).not.toBe(first.userId);
    expect(first.settings.onboardingStatus).toBe('pending');
    expect(first.settings.onboardingStep).toBe('welcome');
  });

  it('supports resumable and skippable onboarding', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(12345);

    const started = await service.startOnboarding(
      identity.userId,
      identity.userId,
    );
    expect(started.onboardingStatus).toBe('in_progress');

    const advanced = await service.advanceOnboarding(
      identity.userId,
      identity.userId,
      'locale',
    );
    expect(advanced.onboardingStep).toBe('locale');

    const skipped = await service.skipOnboarding(
      identity.userId,
      identity.userId,
    );
    expect(skipped.onboardingStatus).toBe('skipped');

    const resumed = await service.startOnboarding(
      identity.userId,
      identity.userId,
    );
    expect(resumed.onboardingStatus).toBe('in_progress');
    expect(resumed.onboardingStep).toBe('locale');

    const completed = await service.advanceOnboarding(
      identity.userId,
      identity.userId,
      'done',
    );
    expect(completed.onboardingStatus).toBe('completed');
    expect(completed.onboardingStep).toBe('done');

    const skippedAfterCompletion = await service.skipOnboarding(
      identity.userId,
      identity.userId,
    );
    expect(skippedAfterCompletion.onboardingStatus).toBe('completed');
  });

  it('updates settings only for the same internal user', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(12345);

    const updated = await service.updateSettings(
      identity.userId,
      identity.userId,
      {
        locale: 'vi',
        preferences: { role: 'AI Engineer' },
      },
    );
    expect(updated.locale).toBe('vi');
    expect(updated.preferences).toEqual({ role: 'AI Engineer' });

    const merged = await service.updateSettings(
      identity.userId,
      identity.userId,
      { preferences: { location: 'Ho Chi Minh City' } },
    );
    expect(merged.preferences).toEqual({
      role: 'AI Engineer',
      location: 'Ho Chi Minh City',
    });
  });

  it('denies cross-user settings reads, writes and deletion', async () => {
    const service = makeService();
    const first = await service.resolveIdentity(12345);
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
  });

  it('deletes settings and lets the subject resolve to a fresh user', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(12345);

    expect(await service.deleteUser(identity.userId, identity.userId)).toBe(
      true,
    );
    await expect(
      service.getSettings(identity.userId, identity.userId),
    ).rejects.toBeInstanceOf(Error);

    const fresh = await service.resolveIdentity(12345);
    expect(fresh.userId).not.toBe(identity.userId);
    expect(fresh.settings.onboardingStatus).toBe('pending');
  });
});

describe('Phase 02 local update claims', () => {
  it('claims once, reports in-progress and then duplicate completion', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(12345);

    const first = await service.claimUpdate(identity.userId, 9001);
    expect(first.decision).toBe('process');
    if (first.decision !== 'process') return;

    const concurrent = await service.claimUpdate(identity.userId, 9001);
    expect(concurrent.decision).toBe('in-progress');

    expect(
      await service.completeUpdate(
        identity.userId,
        9001,
        first.claim.leaseToken,
      ),
    ).toBe(true);
    const duplicate = await service.claimUpdate(identity.userId, 9001);
    expect(duplicate.decision).toBe('duplicate');
  });

  it('rejects a stale lease token after a claim is completed', async () => {
    const service = makeService();
    const identity = await service.resolveIdentity(12345);

    const first = await service.claimUpdate(identity.userId, 9003);
    expect(first.decision).toBe('process');
    if (first.decision !== 'process') return;

    expect(
      await service.completeUpdate(
        identity.userId,
        9003,
        '00000000-0000-4000-8000-000000000000',
      ),
    ).toBe(false);
    expect(
      await service.completeUpdate(
        identity.userId,
        9003,
        first.claim.leaseToken,
      ),
    ).toBe(true);
  });

  it('retries a failed claim within the attempt bound and then stops', async () => {
    const service = makeService({ maxAttempts: 2 });
    const identity = await service.resolveIdentity(12345);

    const first = await service.claimUpdate(identity.userId, 9002);
    expect(first.decision).toBe('process');
    if (first.decision !== 'process') return;
    await service.failUpdate(
      identity.userId,
      9002,
      first.claim.leaseToken,
      'synthetic failure',
    );

    const second = await service.claimUpdate(identity.userId, 9002);
    expect(second.decision).toBe('process');
    if (second.decision !== 'process') return;
    expect(second.claim.attemptCount).toBe(2);
    await service.failUpdate(
      identity.userId,
      9002,
      second.claim.leaseToken,
      'synthetic failure',
    );

    const exhausted = await service.claimUpdate(identity.userId, 9002);
    expect(exhausted.decision).toBe('failed');
  });
});

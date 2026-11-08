import { describe, expect, it } from 'vitest';
import { endPlan, initialOf, isAccount, methodName, planOf, signInStandIn, startTrial, TRIAL_DAYS, trialDaysLeft } from './account';

const NOW = new Date(2026, 10, 6, 12).getTime();
const DAY = 24 * 3600 * 1000;

describe('the account stand-in', () => {
  it('signs in on this computer with a free plan', () => {
    const a = signInStandIn('google', NOW);
    expect(a).toMatchObject({ method: 'google', plan: 'free', trialEnds: null, since: NOW });
    expect(isAccount(a)).toBe(true);
    expect(methodName(a)).toBe('Google');
    expect(methodName(signInStandIn('email', NOW))).toBe('email');
  });

  it('a free week makes it Pro and counts the days down', () => {
    const trial = startTrial(signInStandIn('google', NOW), NOW);
    expect(planOf(trial)).toBe('pro');
    expect(trial.trialEnds).toBe(NOW + TRIAL_DAYS * DAY);
    expect(trialDaysLeft(trial, NOW)).toBe(7);
    expect(trialDaysLeft(trial, NOW + 3 * DAY)).toBe(4);
    expect(trialDaysLeft(trial, NOW + 30 * DAY)).toBe(0);
    expect(planOf(endPlan(trial))).toBe('free');
    expect(trialDaysLeft(endPlan(trial), NOW)).toBeNull();
  });

  it('is free with no account, and the avatar shows an initial', () => {
    expect(planOf(null)).toBe('free');
    expect(trialDaysLeft(null, NOW)).toBeNull();
    expect(initialOf(signInStandIn('google', NOW))).toBe('Y');
    expect(initialOf(null)).toBe('?');
  });

  it('only accepts a stored account that looks like one', () => {
    expect(isAccount(null)).toBe(false);
    expect(isAccount({ method: 'twitter', email: 'a', name: 'b', plan: 'free' })).toBe(false);
    expect(isAccount({ method: 'google', email: 'a', name: 'b', plan: 'gold' })).toBe(false);
    expect(isAccount({ method: 'email', email: 'a', name: 'b', plan: 'pro', trialEnds: null, since: 1 })).toBe(true);
  });
});

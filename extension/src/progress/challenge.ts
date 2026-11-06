// The monthly watching challenge and its prize.
import { monthKey, monthsBetween } from './dates';
import type { AccessoryId, Challenge } from './types';

export const CHALLENGE_HOURS = 15;
export const CHALLENGE_SECS = CHALLENGE_HOURS * 3600;
/** Awarded instead of an accessory when there is nothing left to win. */
export const PRIZE_GEMS = 200;

/** The first designed month (the scarf). Later months rotate through what the learner doesn't own yet. */
const FIRST_MONTH = '2026-11';
const PRIZE_ORDER: AccessoryId[] = ['scarf', 'crown', 'headphones', 'partyHat'];

/**
 * The prize for a month: the next accessory in the rotation that the learner doesn't own, never one they
 * already have. If they own everything, gems. It is chosen once, when the month's challenge starts.
 */
export function prizeFor(month: string, owned: AccessoryId[]): AccessoryId | 'gems' {
  const pool = PRIZE_ORDER.filter((id) => !owned.includes(id));
  if (pool.length === 0) return 'gems';
  const step = Math.max(0, monthsBetween(FIRST_MONTH, month));
  return pool[step % pool.length]!;
}

export function newChallenge(now: number, owned: AccessoryId[]): Challenge {
  const month = monthKey(now);
  return { month, prize: prizeFor(month, owned), secs: 0, claimed: false };
}

export const challengeDone = (c: Challenge): boolean => c.secs >= CHALLENGE_SECS;

/** Hours watched this month, to one decimal place, capped at the target: "9 of 15 h". */
export function challengeHours(c: Challenge): number {
  return Math.round((Math.min(c.secs, CHALLENGE_SECS) / 3600) * 10) / 10;
}

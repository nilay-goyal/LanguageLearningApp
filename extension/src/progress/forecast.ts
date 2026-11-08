// "No subtitles in 7 months" (V8Forecast): how long until the learner could watch without help, at a daily pace.
// It is an estimate on the same placeholder curve as the "Your path" card (src/onboarding/projection.ts): where
// they are now (the share of words they already knew over the last two weeks, else the hours they have watched)
// and how many hours of watching it takes to reach the "no help" level. It is not measured, and the numbers
// change as the curve is tuned.
import { MAX_UNDERSTANDING, understandingAtHour } from '../onboarding/projection';
import { addDays, dayKey } from './dates';
import type { Progress } from './types';

/** Understanding at which subtitles are no longer needed. The curve never quite reaches 100%. */
export const NO_HELP = 0.85;
/** The paces the switch offers, in minutes a day. */
export const PACES = [10, 20, 30, 45] as const;
export type Pace = (typeof PACES)[number];

/** The hour of the course at which understanding reaches a share, from 0 to just under the top of the curve. */
export function hourAtUnderstanding(share: number): number {
  const s = Math.min(MAX_UNDERSTANDING - 0.001, Math.max(0.001, share));
  return 68 - 20 * Math.log(MAX_UNDERSTANDING / s - 1);
}

/** The share of words already known over the last two weeks, as a share from 0 to 1, or null if too little was shown. */
function recentShare(p: Progress, now: number): number | null {
  const today = dayKey(now);
  let shown = 0;
  let known = 0;
  for (let i = 0; i < 14; i++) {
    const day = p.understoodByDay[addDays(today, -i)];
    if (day) {
      shown += day.shown;
      known += day.known;
    }
  }
  return shown >= 10 ? known / shown : null;
}

export interface Forecast {
  /** Understanding now, as a whole percent. */
  nowPct: number;
  /** Days of watching at this pace until "no help". */
  days: number;
  /** "7 months". */
  when: string;
  /** "June 2027". */
  date: string;
  minutesPerDay: number;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "9 days", "7 months", "3 years". */
export function whenLabel(days: number): string {
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'}`;
  const months = Math.round(days / 30);
  if (months < 24) return `${months} ${months === 1 ? 'month' : 'months'}`;
  return `${Math.round(months / 12)} years`;
}

export function forecast(p: Progress, minutesPerDay: number, now: number): Forecast {
  const recent = recentShare(p, now);
  // Where they are on the curve: what they have been understanding lately, or else the hours they have watched.
  const hour = recent !== null ? hourAtUnderstanding(recent) : (p.onboarding?.startHour ?? 0) + p.totalSecs / 3600;
  const remaining = Math.max(0, hourAtUnderstanding(NO_HELP) - hour);
  const days = Math.ceil(remaining / (minutesPerDay / 60));
  const end = new Date(now + days * 24 * 3600 * 1000);
  return {
    nowPct: Math.round((recent ?? understandingAtHour(hour)) * 100),
    days,
    when: whenLabel(days),
    date: `${MONTHS[end.getMonth()]} ${end.getFullYear()}`,
    minutesPerDay,
  };
}

/** The pace the switch starts on: their daily goal, or the nearest pace to it. */
export function startingPace(goalMin: number): Pace {
  return PACES.reduce((best, v) => (Math.abs(v - goalMin) < Math.abs(best - goalMin) ? v : best), PACES[0] as Pace);
}

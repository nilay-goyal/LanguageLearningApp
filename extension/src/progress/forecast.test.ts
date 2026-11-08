import { describe, expect, it } from 'vitest';
import { MAX_UNDERSTANDING, understandingAtHour } from '../onboarding/projection';
import { dayKey } from './dates';
import { forecast, hourAtUnderstanding, NO_HELP, PACES, startingPace, whenLabel } from './forecast';
import { newProgress } from './progress';
import type { Progress } from './types';

const NOV6 = new Date(2026, 10, 6, 12).getTime();

/** A learner who knew 41 of every 100 words they were shown. */
const learner = (known = 41): Progress => ({ ...newProgress(NOV6), understoodByDay: { [dayKey(NOV6)]: { shown: 100, known } } });

describe('the forecast', () => {
  it('finds the hour for a share of understanding, the opposite of the curve', () => {
    for (const hour of [30, 68, 100, 140]) expect(hourAtUnderstanding(understandingAtHour(hour))).toBeCloseTo(hour, 5);
    // Asking for more than the curve ever gives is held just under its top.
    expect(Number.isFinite(hourAtUnderstanding(MAX_UNDERSTANDING + 0.5))).toBe(true);
  });

  it('gives about 7 months at 20 minutes a day for someone at 41%, as in the design', () => {
    const f = forecast(learner(), 20, NOV6);
    expect(f.nowPct).toBe(41);
    expect(f.when).toBe('6 months');
    expect(f.days).toBeGreaterThan(150);
    expect(f.days).toBeLessThan(230);
    expect(f.minutesPerDay).toBe(20);
  });

  it('takes longer at a slower pace and shorter at a faster one', () => {
    const days = PACES.map((m) => forecast(learner(), m, NOV6).days);
    expect(days).toEqual([...days].sort((a, b) => b - a));
    expect(days[0]).toBeGreaterThan(days[3]! * 3);
  });

  it('names the month it falls in', () => {
    const f = forecast(learner(), 20, NOV6);
    const end = new Date(NOV6 + f.days * 86_400_000);
    expect(f.date).toBe(`${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][end.getMonth()]} ${end.getFullYear()}`);
    expect(f.date).toMatch(/^[A-Z][a-z]+ 20\d\d$/);
  });

  it('falls back to the hours watched when too few words were shown to measure', () => {
    const fresh = { ...newProgress(NOV6), totalSecs: 30 * 3600, onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: [], step: 7, done: true } } satisfies Progress;
    const f = forecast(fresh as Progress, 20, NOV6);
    expect(f.nowPct).toBe(Math.round(understandingAtHour(60) * 100));
    expect(forecast(newProgress(NOV6), 20, NOV6).days).toBeGreaterThan(f.days);
  });

  it('is zero days once they are already there', () => {
    const f = forecast(learner(88), 20, NOV6);
    expect(f.days).toBe(0);
    expect(f.when).toBe('0 days');
  });

  it('words a length of time the way the design does', () => {
    expect(whenLabel(1)).toBe('1 day');
    expect(whenLabel(12)).toBe('12 days');
    expect(whenLabel(45)).toBe('2 months');
    expect(whenLabel(210)).toBe('7 months');
    expect(whenLabel(30)).toBe('1 month');
    expect(whenLabel(1100)).toBe('3 years');
  });

  it('starts the pace switch on the goal, or the nearest pace', () => {
    expect([10, 20, 30, 45].map(startingPace)).toEqual([10, 20, 30, 45]);
    expect(startingPace(25)).toBe(20);
    expect(startingPace(40)).toBe(45);
    expect(NO_HELP).toBeLessThan(MAX_UNDERSTANDING);
  });
});

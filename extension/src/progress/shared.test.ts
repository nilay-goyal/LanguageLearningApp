import { describe, expect, it } from 'vitest';
import { CATALOG } from './wardrobe';
import { applyShared, withPlan } from './shared';
import { addWatch, newProgress } from './progress';
import { mergeStreaks } from './streak';
import { languageSummary, isStarted } from './summary';
import { dayKey } from './dates';
import type { Progress } from './types';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOV6 = at(2026, 11, 6, 21);
const NOV5 = at(2026, 11, 5, 21);
const DAY = 24 * 3600 * 1000;

const withStreak = (p: Progress, count: number, lastDay: string | null): Progress => ({ ...p, streak: { count, lastDay } });

describe('one streak across languages', () => {
  it('keeps the most recent streak, and the longer one on a tie', () => {
    expect(mergeStreaks([])).toEqual({ count: 0, lastDay: null, freezes: 0 });
    expect(mergeStreaks([{ count: 12, lastDay: '2026-11-05' }, { count: 1, lastDay: '2026-11-06' }])).toEqual({ count: 1, lastDay: '2026-11-06', freezes: 0 });
    expect(mergeStreaks([{ count: 3, lastDay: '2026-11-06' }, { count: 5, lastDay: '2026-11-06' }])).toEqual({ count: 5, lastDay: '2026-11-06', freezes: 0 });
    expect(mergeStreaks([{ count: 0, lastDay: null }, { count: 2, lastDay: '2026-11-04', freezes: 1 }])).toEqual({ count: 2, lastDay: '2026-11-04', freezes: 1 });
  });

  it('a day watched in Spanish keeps a streak built in French', () => {
    const french = withStreak(newProgress(NOV5 - 40 * DAY), 12, dayKey(NOV5));
    const { writes } = applyShared({ fr: french }, 'es', newProgress(NOV6), { type: 'watch', secs: 20 * 60 }, NOV6);
    expect(writes.es!.streak).toMatchObject({ count: 13, lastDay: dayKey(NOV6) });
    // The French record learns it too, so both agree.
    expect(writes.fr!.streak).toMatchObject({ count: 13, lastDay: dayKey(NOV6) });
    // Everything else stays with its own language.
    expect(writes.es!.totalSecs).toBe(20 * 60);
    expect(writes.fr!.totalSecs).toBe(french.totalSecs);
  });

  it('writes only the language acted on when the streak did not change', () => {
    const french = withStreak(newProgress(NOV6), 4, dayKey(NOV6));
    const spanish = withStreak(newProgress(NOV6), 4, dayKey(NOV6));
    const { writes } = applyShared({ fr: french, es: spanish }, 'fr', newProgress(NOV6), { type: 'watch', secs: 60 }, NOV6);
    expect(Object.keys(writes)).toEqual(['fr']);
  });

  it('starts a language with no record from the fresh one', () => {
    const { writes } = applyShared({}, 'fr', newProgress(NOV6), { type: 'watch', secs: 30 }, NOV6);
    expect(Object.keys(writes)).toEqual(['fr']);
    expect(writes.fr!.totalSecs).toBe(30);
  });
});

describe('language summaries', () => {
  it('describes level, stage and words, as on the switcher', () => {
    let p = addWatch(newProgress(NOV6), 7 * 3600 + 20 * 60, NOV6, { knownWords: 342 });
    expect(languageSummary(p)).toMatchObject({ level: 11, stage: 'Sprout', words: 342, text: 'Lvl 11 · Sprout · 342 words' });
    p = newProgress(NOV6);
    expect(languageSummary(p).text).toBe('Lvl 1 · Seed · 0 words');
  });

  it('counts a language as started once its onboarding is done', () => {
    expect(isStarted(newProgress(NOV6))).toBe(false);
    expect(isStarted({ ...newProgress(NOV6), onboarding: { language: 'es', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: [], step: 7, done: true } })).toBe(true);
  });
});

describe('what the plan allows', () => {
  const rich: Progress = { ...newProgress(NOV6), streak: { count: 9, lastDay: dayKey(NOV6), freezes: 5 } };

  it('the free plan holds at most 2 streak freezes, Pro holds up to 5', () => {
    expect(withPlan(rich, 'free').streak.freezes).toBe(2);
    expect(withPlan(rich, 'pro').streak.freezes).toBe(5);
    expect(withPlan({ ...rich, streak: { ...rich.streak, freezes: 1 } }, 'free').streak.freezes).toBe(1);
  });

  it('Pro has every wardrobe item, the free plan only what it has earned', () => {
    expect(withPlan(rich, 'free').owned).toEqual(['beret']);
    expect(withPlan(rich, 'pro').owned.sort()).toEqual(CATALOG.map((i) => i.id).sort());
  });

  it('applies the plan when an action is saved', () => {
    const { writes } = applyShared({ fr: rich }, 'fr', newProgress(NOV6), { type: 'watch', secs: 60 }, NOV6, 'free');
    expect(writes.fr!.streak.freezes).toBe(2);
    const pro = applyShared({ fr: rich }, 'fr', newProgress(NOV6), { type: 'watch', secs: 60 }, NOV6, 'pro');
    expect(pro.writes.fr!.owned).toHaveLength(CATALOG.length);
  });
});

import { describe, expect, it } from 'vitest';
import { applyAction } from './actions';
import { addDays, dayKey, daysBetween } from './dates';
import { chestAt, dismissMilestone, FREEZE_CAP, FREEZE_CAP_PRO, milestoneCopy, pendingMilestone, starsOf, streakAfterGoal, streakAlive } from './milestones';
import { addWatch, newProgress, recordCheck, saveWord, streakNow } from './progress';
import { secsForLevel } from './levels';
import type { Progress } from './types';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOV6 = at(2026, 11, 6, 21);
const DAY = 24 * 3600 * 1000;
const MIN = 60;

describe('days between', () => {
  it('counts whole days across a month end and a daylight-saving change', () => {
    expect(daysBetween('2026-11-05', '2026-11-06')).toBe(1);
    expect(daysBetween('2026-11-30', '2026-12-02')).toBe(2);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(daysBetween('2026-11-06', '2026-11-06')).toBe(0);
    expect(daysBetween('2026-11-06', '2026-11-04')).toBe(-2);
  });
});

describe('streak freezes', () => {
  it('a day missed breaks the streak when there is no freeze', () => {
    expect(streakAfterGoal({ count: 5, lastDay: '2026-11-04' }, '2026-11-06')).toEqual({ count: 1, lastDay: '2026-11-06', freezes: 0 });
    expect(streakAfterGoal({ count: 5, lastDay: '2026-11-05' }, '2026-11-06')).toEqual({ count: 6, lastDay: '2026-11-06', freezes: 0 });
    expect(streakAfterGoal({ count: 0, lastDay: null }, '2026-11-06')).toEqual({ count: 1, lastDay: '2026-11-06', freezes: 0 });
  });

  it('a freeze covers one missed day and is used up, two cover two', () => {
    expect(streakAfterGoal({ count: 5, lastDay: '2026-11-04', freezes: 1 }, '2026-11-06')).toEqual({ count: 6, lastDay: '2026-11-06', freezes: 0 });
    expect(streakAfterGoal({ count: 5, lastDay: '2026-11-03', freezes: 2 }, '2026-11-06')).toEqual({ count: 6, lastDay: '2026-11-06', freezes: 0 });
    // More days missed than freezes: it breaks and the freezes stay.
    expect(streakAfterGoal({ count: 5, lastDay: '2026-11-02', freezes: 2 }, '2026-11-06')).toEqual({ count: 1, lastDay: '2026-11-06', freezes: 2 });
  });

  it('shows a streak as alive while freezes cover the days missed', () => {
    expect(streakAlive({ count: 5, lastDay: '2026-11-05' }, '2026-11-06')).toBe(true);
    expect(streakAlive({ count: 5, lastDay: '2026-11-04' }, '2026-11-06')).toBe(false);
    expect(streakAlive({ count: 5, lastDay: '2026-11-04', freezes: 1 }, '2026-11-06')).toBe(true);
    expect(streakAlive({ count: 0, lastDay: null }, '2026-11-06')).toBe(false);
    const p: Progress = { ...newProgress(NOV6), streak: { count: 9, lastDay: dayKey(NOV6 - 2 * DAY), freezes: 1 } };
    expect(streakNow(p, NOV6)).toBe(9);
  });

  it('watching the next day after a covered miss keeps the streak and spends the freeze', () => {
    const p: Progress = { ...newProgress(NOV6), streak: { count: 9, lastDay: dayKey(NOV6 - 2 * DAY), freezes: 1 } };
    const done = addWatch(p, 20 * MIN, NOV6);
    expect(done.streak).toMatchObject({ count: 10, freezes: 0 });
  });
});

describe('stars on the level map', () => {
  it('gives one star for reaching a level, one for the daily goal that day, one for a quick check', () => {
    // 15 minutes watched reaches level 2, but the 20 minute goal is not met yet.
    let p = addWatch(newProgress(NOV6), 15 * MIN, NOV6);
    expect(p.levels['2']).toMatchObject({ goal: false, check: false });
    expect(starsOf(p, 1)).toBe(1);
    // Past the 20 minute goal on the same day: the goal star arrives for the level reached today.
    p = addWatch(p, 6 * MIN, NOV6);
    expect(p.levels['2']!.goal).toBe(true);
    p = addWatch(p, 10 * MIN, NOV6);
    expect(starsOf(p, 2)).toBe(2);
    // Acing a quick check while on level 3 gives that level its check star.
    expect(p.levels['3']).toBeDefined();
    p = recordCheck(p, true, NOV6);
    expect(starsOf(p, 3)).toBe(3);
  });

  it('gives no goal star for a level reached on a day the goal was not met, and none for unreached levels', () => {
    let p = addWatch(newProgress(NOV6), 15 * MIN, NOV6);
    p = addWatch(p, 3 * MIN, NOV6 + DAY);
    expect(p.levels['2']!.goal).toBe(false);
    expect(starsOf(p, 2)).toBe(1);
    expect(starsOf(p, 3)).toBe(0);
  });

  it('only a right answer earns the check star', () => {
    let p = addWatch(newProgress(NOV6), 50 * MIN, NOV6);
    p = recordCheck(p, false, NOV6);
    expect(p.levels['4']!.check).toBe(false);
  });
});

describe('milestones', () => {
  it('queues a celebration when a level is reached, and one for the highest when several pile up', () => {
    let p = addWatch(newProgress(NOV6), 15 * MIN, NOV6);
    expect(pendingMilestone(p)).toEqual({ kind: 'level', level: 2 });
    p = addWatch(p, 15 * MIN, NOV6);
    expect(p.milestones.pending).toEqual([{ kind: 'level', level: 3 }]);
    expect(p.gems).toBe(0);
  });

  it('a new stage pays 100 gems and says which stage', () => {
    const p = addWatch(newProgress(NOV6), secsForLevel(5), NOV6);
    expect(p.milestones.pending).toEqual([{ kind: 'level', level: 5, stage: 'sprout' }]);
    expect(p.gems).toBe(100);
  });

  it('is shown once: the popup dismisses the first and the rest follow', () => {
    let p = addWatch(newProgress(NOV6), 15 * MIN, NOV6);
    p = saveManyWords(p, 100);
    expect(p.milestones.pending.map((m) => m.kind)).toEqual(['level', 'words100']);
    p = applyAction(p, { type: 'milestoneSeen' }, NOV6).progress;
    expect(pendingMilestone(p)).toEqual({ kind: 'words100' });
    p = dismissMilestone(dismissMilestone(p));
    expect(pendingMilestone(p)).toBeNull();
  });

  it('100 saved words pays 50 gems once', () => {
    let p = saveManyWords(newProgress(NOV6), 99);
    expect(p.milestones.pending).toEqual([]);
    p = saveManyWords(p, 1, 99);
    expect(p.milestones.pending).toEqual([{ kind: 'words100' }]);
    expect(p.gems).toBe(50);
    p = saveManyWords(dismissMilestone(p), 5, 100);
    expect(p.milestones.pending).toEqual([]);
    expect(p.gems).toBe(50);
  });

  it('a 7 day streak gives a streak freeze, up to the most that can be held', () => {
    let p = newProgress(at(2026, 11, 1));
    for (let i = 0; i < 7; i++) p = addWatch(p, 20 * MIN, at(2026, 11, 1) + i * DAY);
    expect(p.streak).toMatchObject({ count: 7, freezes: 1 });
    expect(p.milestones.pending.some((m) => m.kind === 'streak7')).toBe(true);
    // Pro can hold more: up to five. The free plan's lower limit is applied when the record is saved (see withPlan).
    const full: Progress = { ...newProgress(NOV6), streak: { count: 6, lastDay: addDays(dayKey(NOV6), -1), freezes: FREEZE_CAP } };
    expect(addWatch(full, 20 * MIN, NOV6).streak.freezes).toBe(FREEZE_CAP + 1);
    const maxed: Progress = { ...full, streak: { ...full.streak, freezes: FREEZE_CAP_PRO } };
    expect(addWatch(maxed, 20 * MIN, NOV6).streak.freezes).toBe(FREEZE_CAP_PRO);
  });

  it('reads the way the designs do, with the language filled in', () => {
    expect(milestoneCopy({ kind: 'words100' }, 'French')).toMatchObject({ big: '100 words', line: 'saved', reward: '+50 gems' });
    expect(milestoneCopy({ kind: 'streak7' }, 'Spanish')).toMatchObject({ big: '7 days', line: 'in a row', reward: '+1 streak freeze' });
    expect(milestoneCopy({ kind: 'streak7' }, 'Spanish').sub).toContain('A full week of Spanish.');
    expect(milestoneCopy({ kind: 'level', level: 40, stage: 'bloom' }, 'French')).toMatchObject({ big: 'Bloom', line: 'unlocked', reward: '+100 gems' });
    expect(milestoneCopy({ kind: 'level', level: 40, stage: 'bloom' }, 'French').sub).toBe('You follow most scenes now. Headphones are waiting in your wardrobe.');
    expect(milestoneCopy({ kind: 'level', level: 13 }, 'French')).toMatchObject({ big: 'Level 13', line: 'reached', reward: '' });
    expect(milestoneCopy({ kind: 'level', level: 13 }, 'French').sub).toBe('Sunglasses is waiting in your wardrobe.');
    expect(chestAt(13)).toBe('Sunglasses');
    expect(chestAt(14)).toBeNull();
  });
});

function saveManyWords(p: Progress, count: number, from = 0): Progress {
  let next = p;
  for (let i = 0; i < count; i++) next = saveWord(next, { french: `mot${from + i}`, english: `word${from + i}` }, NOV6).progress;
  return next;
}

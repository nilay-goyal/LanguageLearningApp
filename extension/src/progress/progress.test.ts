import { describe, expect, it } from 'vitest';
import { CHALLENGE_SECS, PRIZE_GEMS, prizeFor } from './challenge';
import { addDays, daysLeftInMonth, dayKey, hoursUntilReset, monthsBetween } from './dates';
import { hoursToLevel, levelInfo, minutesLeft, secsForLevel, stageForLevel } from './levels';
import {
  addWatch,
  claimChallenge,
  claimQuest,
  completeWatering,
  currentQuests,
  isWilting,
  knownNow,
  minutesToSave,
  minutesToday,
  newProgress,
  questsLeft,
  recordCheck,
  registerInterest,
  saveWord,
  setOnboarding,
  streakNow,
  tapItem,
  understoodDelta,
  understoodPct,
  unlockLabel,
  wiltingWords,
  wordsThisWeek,
  WILT_DAYS,
} from './progress';
import { isAction } from './actions';
import { normalise } from './storage';
import type { Progress } from './types';

// Local dates, so these hold in any time zone.
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const NOV6 = at(2026, 11, 6, 21);
const MIN = 60;
const DAY = 24 * 3600 * 1000;

const watch = (p: Progress, minutes: number, now: number) => addWatch(p, minutes * MIN, now);
const goalMet = (p: Progress, now: number) => watch(p, 20, now);

describe('levels', () => {
  it('the first hour counts in 15-minute steps, then one level an hour', () => {
    const at = (minutes: number) => levelInfo(minutes * 60).level;
    expect([at(0), at(14), at(15), at(30), at(45), at(59), at(60), at(119), at(120), at(420)]).toEqual([1, 1, 2, 3, 4, 4, 5, 5, 6, 11]);
    expect(secsForLevel(2)).toBe(15 * 60);
    expect(secsForLevel(5)).toBe(3600);
    expect(secsForLevel(11)).toBe(7 * 3600);
  });

  it('reports the time into a level and the time left, as on the Journey screen', () => {
    const info = levelInfo(7 * 3600 + 20 * 60);
    expect(info).toMatchObject({ level: 11, stage: 'sprout', into: 20 * 60, needs: 3600, left: 40 * 60 });
    expect(info.fraction).toBeCloseTo(1 / 3, 3);
    expect(minutesLeft(info)).toBe(40);
  });

  it('stages change at levels 5, 15, 40 and 100', () => {
    const stages = [1, 4, 5, 14, 15, 39, 40, 99, 100, 150].map(stageForLevel);
    expect(stages).toEqual(['seed', 'seed', 'sprout', 'sprout', 'bud', 'bud', 'bloom', 'bloom', 'full', 'full']);
  });

  it('counts the hours to a stage', () => {
    expect(hoursToLevel(7 * 3600 + 20 * 60, 15)).toBeCloseTo(3 + 2 / 3, 3);
    expect(hoursToLevel(1e9, 15)).toBe(0);
  });

  it('never goes below level 1 or past the top', () => {
    expect(levelInfo(-50).level).toBe(1);
    expect(levelInfo(1e9).level).toBe(300);
  });
});

describe('dates', () => {
  it('adds days across a month end and a daylight-saving change', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('counts the hours to the learner’s midnight', () => {
    expect(hoursUntilReset(at(2026, 11, 6, 15, 0))).toBe(9);
    expect(hoursUntilReset(at(2026, 11, 6, 23, 59))).toBe(1);
  });

  it('counts months and days left', () => {
    expect(monthsBetween('2026-11', '2027-02')).toBe(3);
    expect(monthsBetween('2026-11', '2026-10')).toBe(-1);
    expect(daysLeftInMonth(at(2026, 11, 6))).toBe(24);
  });
});

describe('watching', () => {
  it('records the day’s minutes and the time that sets the level', () => {
    const p = watch(newProgress(NOV6), 14, NOV6);
    expect(minutesToday(p, NOV6)).toBe(14);
    expect(p.totalSecs).toBe(14 * MIN);
    expect(levelInfo(p.totalSecs).level).toBe(1);
    expect(levelInfo(watch(p, 1, NOV6).totalSecs).level).toBe(2);
  });

  it('ignores zero and negative time', () => {
    const p = newProgress(NOV6);
    expect(addWatch(p, 0, NOV6)).toBe(p);
    expect(addWatch(p, -5, NOV6)).toBe(p);
  });

  it('keeps about two months of days, not forever', () => {
    let p = newProgress(at(2026, 1, 1));
    for (let i = 0; i < 90; i++) p = watch(p, 1, at(2026, 1, 1) + i * DAY);
    expect(Object.keys(p.secsByDay).length).toBeLessThanOrEqual(63);
  });

  it('unlocks what is in a chest on reaching its level: sunglasses 13, party hat 18, crown 22, headphones 40', () => {
    let p = newProgress(NOV6);
    expect(p.owned).toEqual(['beret']);
    const atLevel = (level: number) => addWatch(p, secsForLevel(level) - p.totalSecs + 60, NOV6);
    p = atLevel(12);
    expect(p.owned).not.toContain('sunglasses');
    p = atLevel(13);
    expect(p.owned).toContain('sunglasses');
    p = atLevel(22);
    expect(p.owned).toEqual(expect.arrayContaining(['partyHat', 'crown']));
    expect(p.owned).not.toContain('headphones');
    p = atLevel(40);
    expect(p.owned).toContain('headphones');
  });
});

describe('streak', () => {
  it('counts a day only once the daily goal is met', () => {
    let p = watch(newProgress(NOV6), 19, NOV6);
    expect(streakNow(p, NOV6)).toBe(0);
    expect(minutesToSave(p, NOV6)).toBe(1);
    p = watch(p, 1, NOV6);
    expect(streakNow(p, NOV6)).toBe(1);
    expect(minutesToSave(p, NOV6)).toBe(0);
  });

  it('builds over consecutive days and counts a day once', () => {
    let p = newProgress(at(2026, 11, 1));
    for (let d = 1; d <= 3; d++) p = goalMet(p, at(2026, 11, d, 20));
    p = watch(p, 10, at(2026, 11, 3, 22));
    expect(p.streak.count).toBe(3);
  });

  it('holds across a daylight-saving change', () => {
    let p = newProgress(at(2026, 3, 7));
    for (const d of [7, 8, 9]) p = goalMet(p, at(2026, 3, d, 20));
    expect(p.streak.count).toBe(3);
  });

  it('still shows yesterday’s streak until today is missed, then restarts at 1', () => {
    let p = newProgress(at(2026, 11, 1));
    p = goalMet(goalMet(p, at(2026, 11, 1, 20)), at(2026, 11, 2, 20));
    expect(streakNow(p, at(2026, 11, 3, 9))).toBe(2);
    expect(streakNow(p, at(2026, 11, 4, 9))).toBe(0);
    p = goalMet(p, at(2026, 11, 4, 20));
    expect(p.streak.count).toBe(1);
  });

  it('counts time on each side of midnight on its own day', () => {
    let p = newProgress(at(2026, 11, 5, 23, 0));
    p = watch(p, 10, at(2026, 11, 5, 23, 50));
    p = watch(p, 15, at(2026, 11, 6, 0, 5));
    expect(minutesToday(p, at(2026, 11, 6, 1))).toBe(15);
    expect(streakNow(p, at(2026, 11, 6, 1))).toBe(0);
  });

  it('follows the goal chosen in onboarding', () => {
    let p = setOnboarding(newProgress(NOV6), { goalMin: 10 }, NOV6);
    p = watch(p, 10, NOV6);
    expect(streakNow(p, NOV6)).toBe(1);
  });
});

describe('quests', () => {
  it('starts each day with three quests and tracks the goal quest', () => {
    let p = newProgress(NOV6);
    expect(currentQuests(p, NOV6).map((q) => q.id)).toEqual(['goal', 'save', 'check']);
    expect(questsLeft(p)).toBe(3);
    p = watch(p, 14, NOV6);
    expect(p.quests.items[0]).toMatchObject({ progress: 14, target: 20 });
    p = watch(p, 30, NOV6);
    expect(p.quests.items[0]!.progress).toBe(20);
    expect(questsLeft(p)).toBe(2);
  });

  it('claims once, only when done, and pays the gems', () => {
    let p = watch(newProgress(NOV6), 20, NOV6);
    expect(claimQuest(newProgress(NOV6), 'goal', NOV6).claimed).toBe(0);
    const first = claimQuest(p, 'goal', NOV6);
    expect(first.claimed).toBe(10);
    expect(first.progress.gems).toBe(10);
    p = first.progress;
    expect(claimQuest(p, 'goal', NOV6).claimed).toBe(0);
    expect(claimQuest(p, 'goal', NOV6).progress.gems).toBe(10);
  });

  it('turns over at midnight and keeps no claim from yesterday', () => {
    let p = claimQuest(watch(newProgress(NOV6), 20, NOV6), 'goal', NOV6).progress;
    const tomorrow = NOV6 + DAY;
    const quests = currentQuests(p, tomorrow);
    expect(quests.every((q) => !q.claimed && q.progress === 0)).toBe(true);
    p = watch(p, 5, tomorrow);
    expect(p.quests.day).toBe(dayKey(tomorrow));
    expect(p.quests.items[0]!.progress).toBe(5);
    expect(p.gems).toBe(10);
  });

  it('counts saved words toward "save 5", each word once', () => {
    let p = newProgress(NOV6);
    for (let i = 0; i < 4; i++) p = saveWord(p, { french: `mot${i}`, english: `word${i}` }, NOV6).progress;
    const again = saveWord(p, { french: 'Mot0', english: 'word0' }, NOV6);
    expect(again.added).toBe(false);
    expect(p.quests.items[1]!.progress).toBe(4);
    p = saveWord(p, { french: 'mot4', english: 'word4' }, NOV6).progress;
    p = saveWord(p, { french: 'mot5', english: 'word5' }, NOV6).progress;
    expect(p.quests.items[1]!.progress).toBe(5);
    expect(p.saved).toHaveLength(6);
  });

  it('counts only right answers toward "ace a quick check"', () => {
    let p = newProgress(NOV6);
    p = recordCheck(recordCheck(recordCheck(p, true, NOV6), false, NOV6), true, NOV6);
    expect(p.quests.items[2]!.progress).toBe(2);
    p = recordCheck(recordCheck(p, true, NOV6), true, NOV6);
    expect(p.quests.items[2]!.progress).toBe(3);
  });
});

describe('wardrobe', () => {
  it('starts owning only the beret, wearing it', () => {
    const p = newProgress(NOV6);
    expect(p.owned).toEqual(['beret']);
    expect(p.wearing.hat).toBe('beret');
  });

  it('wears and takes off what is owned, one hat at a time', () => {
    let p: Progress = { ...newProgress(NOV6), owned: ['beret', 'sunglasses'] };
    const off = tapItem(p, 'beret', NOV6);
    expect(off.message).toBe('Took off the beret');
    expect(off.progress.wearing.hat).toBeNull();
    const glasses = tapItem(off.progress, 'sunglasses', NOV6);
    expect(glasses.message).toBe('Looking good!');
    expect(glasses.progress.wearing.eyes).toBe('sunglasses');
    p = { ...glasses.progress, gems: 600 };
    p = tapItem(p, 'crown', NOV6).progress;
    expect(p.wearing.hat).toBe('crown');
    expect(p.owned).toContain('crown');
  });

  it('buys with gems, and says how many more are needed otherwise', () => {
    const poor = { ...newProgress(NOV6), gems: 100 };
    const refused = tapItem(poor, 'partyHat', NOV6);
    expect(refused.message).toBe('50 more gems. Finish a quest!');
    expect(refused.progress.gems).toBe(100);
    expect(refused.progress.owned).not.toContain('partyHat');

    const bought = tapItem({ ...poor, gems: 320 }, 'partyHat', NOV6);
    expect(bought.message).toBe('New party hat! −150 gems');
    expect(bought.progress.gems).toBe(170);
    expect(bought.progress.wearing.hat).toBe('partyHat');
  });

  it('explains what unlocks the rest', () => {
    const p = watch(newProgress(NOV6), 0, NOV6);
    expect(tapItem(p, 'scarf', NOV6).message).toBe('Scarf unlocks at 15 h (0/15 h)');
    expect(tapItem(p, 'headphones', NOV6).message).toBe('Headphones unlocks at Lvl 40');
    expect(tapItem(p, 'sunglasses', NOV6).message).toBe('Sunglasses unlocks at Lvl 13');
    expect(unlockLabel(p, 'scarf')).toEqual({ text: 'Watch 15 h', progress: '0/15 h' });
    expect(unlockLabel(p, 'headphones')).toEqual({ text: 'Lvl 40' });
    expect(unlockLabel(p, 'sunglasses')).toEqual({ text: 'Lvl 13' });
    expect(unlockLabel(p, 'crown')).toBeNull();
    expect(unlockLabel(p, 'beret')).toBeNull();
  });
});

describe('monthly challenge', () => {
  it('is the scarf in November 2026', () => {
    expect(newProgress(NOV6).challenge).toMatchObject({ month: '2026-11', prize: 'scarf', secs: 0, claimed: false });
  });

  it('never offers something already owned, and pays gems when everything is owned', () => {
    const owned = ['beret', 'sunglasses', 'scarf'] as const;
    for (let m = 0; m < 12; m++) {
      const month = `${2026 + Math.floor((10 + m) / 12)}-${String(((10 + m) % 12) + 1).padStart(2, '0')}`;
      const prize = prizeFor(month, [...owned]);
      expect(['crown', 'headphones', 'partyHat']).toContain(prize);
    }
    const all = ['beret', 'sunglasses', 'scarf', 'crown', 'headphones', 'partyHat'] as const;
    expect(prizeFor('2027-01', [...all])).toBe('gems');
  });

  it('rotates through what is left from month to month', () => {
    const owned = ['beret', 'sunglasses', 'scarf'] as const;
    const prizes = new Set(['2026-12', '2027-01', '2027-02'].map((m) => prizeFor(m, [...owned])));
    expect(prizes.size).toBe(3);
  });

  it('starts a new challenge when the month turns over', () => {
    let p = watch(newProgress(NOV6), 30, NOV6);
    expect(p.challenge.secs).toBe(30 * MIN);
    p = watch(p, 5, at(2026, 12, 2, 20));
    expect(p.challenge).toMatchObject({ month: '2026-12', secs: 5 * MIN, claimed: false });
  });

  it('gives the prize once 15 hours are watched, and wears it', () => {
    let p = newProgress(NOV6);
    expect(claimChallenge(p, NOV6).prize).toBeNull();
    p = addWatch(p, CHALLENGE_SECS, NOV6);
    const won = claimChallenge(p, NOV6);
    expect(won.prize).toBe('scarf');
    expect(won.progress.owned).toContain('scarf');
    expect(won.progress.wearing.neck).toBe('scarf');
    expect(claimChallenge(won.progress, NOV6).prize).toBeNull();
  });

  it('pays gems instead if the prize was got another way in the meantime', () => {
    let p = addWatch(newProgress(NOV6), CHALLENGE_SECS, NOV6);
    p = { ...p, owned: [...p.owned, 'scarf'] };
    const won = claimChallenge(p, NOV6);
    expect(won.prize).toBe('gems');
    expect(won.gems).toBe(PRIZE_GEMS);
    // Fifteen hours of watching also reached a new stage, which paid its own gems.
    expect(won.progress.gems).toBe(p.gems + PRIZE_GEMS);
  });
});

describe('saved words and watering', () => {
  const word = { french: 'raté', english: 'missed' };

  it('a saved word wilts after three days unwatered', () => {
    const p = saveWord(newProgress(NOV6), word, NOV6).progress;
    expect(wiltingWords(p, NOV6 + (WILT_DAYS - 0.5) * DAY)).toHaveLength(0);
    expect(wiltingWords(p, NOV6 + WILT_DAYS * DAY)).toHaveLength(1);
  });

  it('lists the longest-wilting words first', () => {
    let p = saveWord(newProgress(NOV6), { french: 'b', english: 'b' }, NOV6 + DAY).progress;
    p = saveWord(p, { french: 'a', english: 'a' }, NOV6).progress;
    expect(wiltingWords(p, NOV6 + 10 * DAY).map((w) => w.french)).toEqual(['a', 'b']);
  });

  it('watering makes words fresh, brings missed ones back sooner, and adds two minutes', () => {
    let p = newProgress(NOV6);
    p = saveWord(p, word, NOV6).progress;
    p = saveWord(p, { french: 'gare', english: 'station' }, NOV6).progress;
    const later = NOV6 + 5 * DAY;
    const [raté, gare] = wiltingWords(p, later);
    const done = completeWatering(p, [{ word: raté!, gotIt: true }, { word: gare!, gotIt: false }], later);

    const byFrench = (f: string) => done.saved.find((w) => w.french === f)!;
    expect(isWilting(byFrench(raté!.french), later)).toBe(false);
    expect(isWilting(byFrench(gare!.french), later)).toBe(false);
    expect(isWilting(byFrench(gare!.french), later + DAY)).toBe(true);
    expect(isWilting(byFrench(raté!.french), later + DAY)).toBe(false);

    expect(minutesToday(done, later)).toBe(2);
    expect(done.challenge.secs).toBe(0);
  });

  it('a watering round can finish the day’s goal and keep the streak', () => {
    let p = setOnboarding(newProgress(NOV6), { goalMin: 10 }, NOV6);
    p = watch(p, 8, NOV6);
    p = saveWord(p, word, NOV6).progress;
    p = completeWatering(p, [{ word: p.saved[0]!, gotIt: true }], NOV6);
    expect(streakNow(p, NOV6)).toBe(1);
  });
});

describe('onboarding and waitlist', () => {
  it('saves answers and applies a new daily goal to today’s quest', () => {
    let p = watch(newProgress(NOV6), 5, NOV6);
    p = setOnboarding(p, { goalMin: 30, levelId: 'few', startHour: 30 }, NOV6);
    expect(p.onboarding).toMatchObject({ goalMin: 30, levelId: 'few', startHour: 30, language: 'fr', nudge: true, done: false });
    expect(p.quests.items[0]).toMatchObject({ target: 30, progress: 5 });
    p = setOnboarding(p, { done: true }, NOV6);
    expect(p.onboarding).toMatchObject({ goalMin: 30, done: true });
  });

  it('remembers languages that were tapped but are not available yet, once each', () => {
    let p = registerInterest(newProgress(NOV6), 'es');
    p = registerInterest(registerInterest(p, 'de'), 'es');
    expect(p.waitlist).toEqual(['es', 'de']);
  });
});

describe('words known and the understood estimate', () => {
  const day = (n: number) => NOV6 + n * DAY;
  const withKnown = (p: Progress, now: number, knownWords: number, shown = 0, known = 0) =>
    addWatch(p, 60, now, { knownWords, shown, known });

  it('counts words that became known in the last week', () => {
    let p = newProgress(day(-20));
    p = withKnown(p, day(-10), 100);
    p = withKnown(p, day(-3), 130);
    p = withKnown(p, day(0), 142);
    expect(knownNow(p)).toBe(142);
    expect(wordsThisWeek(p, day(0))).toBe(42);
  });

  it('counts everything as new for a learner under a week old, and never goes negative', () => {
    let p = withKnown(newProgress(NOV6), NOV6, 18);
    expect(wordsThisWeek(p, NOV6)).toBe(18);
    p = { ...p, knownByDay: { [dayKey(NOV6 - 9 * DAY)]: 50, [dayKey(NOV6)]: 40 } };
    expect(wordsThisWeek(p, NOV6)).toBe(0);
  });

  it('gives no estimate until enough French has been shown', () => {
    const p = withKnown(newProgress(NOV6), NOV6, 5, 6, 3);
    expect(understoodPct(p, NOV6)).toBeNull();
  });

  it('is the share of the French shown over seven days that was already known', () => {
    let p = newProgress(day(-10));
    p = withKnown(p, day(-1), 10, 50, 10);
    p = withKnown(p, day(0), 12, 50, 30);
    expect(understoodPct(p, day(0))).toBe(40);
  });

  it('compares with the week before, and says nothing if a week is missing', () => {
    let p = newProgress(day(-20));
    p = withKnown(p, day(-9), 20, 100, 20);
    expect(understoodDelta(p, day(0))).toBeNull();
    p = withKnown(p, day(0), 60, 100, 60);
    expect(understoodPct(p, day(0), 1)).toBe(20);
    expect(understoodDelta(p, day(0))).toBe(40);
  });

  it('never counts more known than shown', () => {
    const p = withKnown(newProgress(NOV6), NOV6, 5, 20, 99);
    expect(understoodPct(p, NOV6)).toBe(100);
  });

  it('keeps the total time, and the place to resume only from watching', () => {
    let p = addWatch(newProgress(NOV6), 90, NOV6, { path: '/watch/123' });
    expect(p.totalSecs).toBe(90);
    expect(p.lastWatch).toBe('/watch/123');
    p = addWatch(p, 30, NOV6);
    expect(p.lastWatch).toBe('/watch/123');
    const seen = newProgress(NOV6);
    expect(completeWatering({ ...seen, saved: [] }, [], NOV6).totalSecs).toBe(0);
  });
});

describe('onboarding steps and services', () => {
  it('remembers the services picked and starts with Netflix and Prime Video ticked', () => {
    let p = setOnboarding(newProgress(NOV6), { language: 'fr', step: 2 }, NOV6);
    expect(p.onboarding).toMatchObject({ services: ['netflix', 'prime'], step: 2, done: false });
    p = setOnboarding(p, { services: ['crave'], step: 3 }, NOV6);
    expect(p.onboarding).toMatchObject({ services: ['crave'], step: 3 });
  });

  it('never loses how far they got when they go back and answer again, and finishing means every card', () => {
    let p = setOnboarding(newProgress(NOV6), { step: 5 }, NOV6);
    p = setOnboarding(p, { levelId: 'basic', step: 4 }, NOV6);
    expect(p.onboarding!.step).toBe(5);
    p = setOnboarding(p, { done: true }, NOV6);
    expect(p.onboarding).toMatchObject({ done: true, step: 6 });
  });

  it('checks the new answers before they touch the record', () => {
    const send = (answers: object) => isAction({ type: 'onboarding', answers });
    expect(send({ step: 3, services: ['netflix', 'crave'] })).toBe(true);
    expect(send({ step: 7 })).toBe(false);
    expect(send({ step: 1.5 })).toBe(false);
    expect(send({ services: ['netflix', 'hulu'] })).toBe(false);
    expect(send({ services: 'netflix' })).toBe(false);
    expect(send({ unknown: 1 })).toBe(false);
  });

  it('fills in steps and services on a record saved before they existed', () => {
    const old = { ...newProgress(NOV6), onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, done: true } };
    expect(normalise(old, NOV6).onboarding).toMatchObject({ step: 6, services: ['netflix', 'prime'] });
    const half = { ...newProgress(NOV6), onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, done: false } };
    expect(normalise(half, NOV6).onboarding!.step).toBe(0);
  });
});

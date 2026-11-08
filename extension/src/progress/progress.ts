// How the learner's progress changes. Every function takes the current record and returns a new one, so
// the background script can apply updates one at a time and the whole thing can be tested without a browser.
import type { ServiceId } from '../platforms/types';
import { unitKey } from '../study/exposure';
import { CHALLENGE_SECS, challengeDone, newChallenge, PRIZE_GEMS } from './challenge';
import { addDays, dayKey, monthKey } from './dates';
import { levelInfo } from './levels';
import { emptyMilestones, markCheckStar, markGoalStars, noteStreak, noteWords, recordLevels, streakAfterGoal, streakAlive } from './milestones';
import { applyCheck, applySeen, type ShownWord } from './words';
import type { AccessoryId, Onboarding, Progress, Quest, QuestId, SavedWord } from './types';
import { itemById, startingOwned, syncUnlocks, tapAccessory, type TapResult } from './wardrobe';

export const DEFAULT_GOAL_MIN = 20;
/** The services ticked when the card first opens (V9Services). */
export const DEFAULT_SERVICES: ServiceId[] = ['netflix', 'prime'];
/** The cards in onboarding: hook, language, services, level, goal, and the sign-up card. */
export const ONBOARDING_CARDS = 6;
export const SAVE_QUEST_TARGET = 5;
export const CHECK_QUEST_TARGET = 3;
export const QUEST_REWARDS: Record<QuestId, number> = { goal: 10, save: 5, check: 15 };
export const QUEST_TITLES: Record<QuestId, string> = { goal: 'Hit your daily goal', save: 'Save 5 new words', check: 'Ace a quick check' };
/** A saved word wilts when it hasn't been watered for this many days. */
export const WILT_DAYS = 3;
export const WATER_BATCH = 3;
/** Finishing a watering round adds this to today's goal. */
export const WATER_SECS = 120;
const DAY_MS = 24 * 3600 * 1000;
const KEEP_DAYS = 62;

export function newProgress(now: number): Progress {
  const owned = startingOwned();
  return {
    version: 1,
    installedAt: now,
    onboarding: null,
    gems: 0,
    streak: { count: 0, lastDay: null },
    secsByDay: {},
    totalSecs: 0,
    lastWatch: null,
    knownByDay: {},
    understoodByDay: {},
    saved: [],
    levels: {},
    milestones: emptyMilestones(),
    words: {},
    quests: { day: dayKey(now), items: freshQuests(DEFAULT_GOAL_MIN) },
    challenge: newChallenge(now, owned),
    owned,
    wearing: { hat: 'beret', eyes: null, neck: null },
    waitlist: [],
    seen: { howItWorks: false },
  };
}

export const goalMinutes = (p: Progress): number => p.onboarding?.goalMin ?? DEFAULT_GOAL_MIN;

function freshQuests(goalMin: number): Quest[] {
  return [
    { id: 'goal', target: goalMin, progress: 0, reward: QUEST_REWARDS.goal, claimed: false },
    { id: 'save', target: SAVE_QUEST_TARGET, progress: 0, reward: QUEST_REWARDS.save, claimed: false },
    { id: 'check', target: CHECK_QUEST_TARGET, progress: 0, reward: QUEST_REWARDS.check, claimed: false },
  ];
}

/** Turns over the daily quests at midnight and the challenge at the start of a month. Every update starts here. */
export function ensureCurrent(p: Progress, now: number): Progress {
  let next = p;
  const day = dayKey(now);
  if (p.quests.day !== day) {
    const minutes = (p.secsByDay[day] ?? 0) / 60;
    const items = freshQuests(goalMinutes(p)).map((q) => (q.id === 'goal' ? { ...q, progress: Math.min(q.target, minutes) } : q));
    next = { ...next, quests: { day, items } };
  }
  if (p.challenge.month !== monthKey(now)) next = { ...next, challenge: newChallenge(now, next.owned) };
  return next;
}

function withQuest(p: Progress, id: QuestId, change: (q: Quest) => Quest): Progress {
  return { ...p, quests: { ...p.quests, items: p.quests.items.map((q) => (q.id === id ? change(q) : q)) } };
}

function pruneDays<T>(byDay: Record<string, T>, today: string): Record<string, T> {
  const oldest = addDays(today, -KEEP_DAYS);
  return Object.fromEntries(Object.entries(byDay).filter(([day]) => day >= oldest));
}

/** What the Netflix tab reports along with the seconds watched. */
export interface WatchExtra {
  /** Where they are, like "/watch/123". */
  path?: string;
  /** French units shown since the last report, and how many of them were already known. */
  shown?: number;
  known?: number;
  /** How many words are known right now. */
  knownWords?: number;
  /** Each word shown since the last report, with how many times. */
  words?: ShownWord[];
}

/** Time spent today counts toward the goal, the streak and the goal quest. Watching also counts toward the challenge and the level. */
function addActive(p: Progress, secs: number, now: number, watching: boolean, extra: WatchExtra = {}): Progress {
  if (!(secs > 0)) return p;
  let next = ensureCurrent(p, now);
  const day = dayKey(now);
  const total = (next.secsByDay[day] ?? 0) + secs;
  const streakBefore = next.streak;
  const levelBefore = levelInfo(next.totalSecs).level;
  const goalMet = total >= goalMinutes(next) * 60;
  // A missed day is covered by a streak freeze, if there is one.
  const streak = goalMet && streakBefore.lastDay !== day ? streakAfterGoal(streakBefore, day) : streakBefore;
  next = {
    ...next,
    streak,
    secsByDay: pruneDays({ ...next.secsByDay, [day]: total }, day),
    challenge: watching ? { ...next.challenge, secs: next.challenge.secs + secs } : next.challenge,
  };
  if (watching) {
    const seen = next.understoodByDay[day] ?? { shown: 0, known: 0 };
    const shown = Math.max(0, Math.floor(extra.shown ?? 0));
    next = applySeen(next, extra.words ?? [], now);
    next = {
      ...next,
      totalSecs: next.totalSecs + secs,
      lastWatch: extra.path ?? next.lastWatch,
      understoodByDay: pruneDays({ ...next.understoodByDay, [day]: { shown: seen.shown + shown, known: seen.known + Math.min(shown, Math.max(0, Math.floor(extra.known ?? 0))) } }, day),
      knownByDay: extra.knownWords === undefined ? next.knownByDay : pruneDays({ ...next.knownByDay, [day]: Math.max(0, Math.floor(extra.knownWords)) }, day),
    };
  }
  next = withQuest(next, 'goal', (q) => ({ ...q, progress: Math.min(q.target, total / 60) }));
  next = recordLevels(next, levelBefore, day);
  if (goalMet) next = markGoalStars(next, day);
  next = noteStreak(next, streakBefore);
  return syncUnlocks(next, levelInfo(next.totalSecs).level);
}

/** Seconds of French captions watched. Called every half minute or so from the Netflix page. */
export const addWatch = (p: Progress, secs: number, now: number, extra?: WatchExtra): Progress => addActive(p, secs, now, true, extra);

// ---- Reading the record ----

export const secsToday = (p: Progress, now: number): number => p.secsByDay[dayKey(now)] ?? 0;
export const minutesToday = (p: Progress, now: number): number => Math.floor(secsToday(p, now) / 60);

/** The streak as it stands: it still shows if today hasn't been done yet, and is gone after a missed day. */
export function streakNow(p: Progress, now: number): number {
  return streakAlive(p.streak, dayKey(now)) ? p.streak.count : 0;
}

/** Minutes still to watch today to keep the streak, or 0 if today is done. */
export function minutesToSave(p: Progress, now: number): number {
  const left = goalMinutes(p) * 60 - secsToday(p, now);
  return left <= 0 ? 0 : Math.ceil(left / 60);
}

/** Words known now: the most recent end-of-day count the Netflix tab reported. */
export function knownNow(p: Progress): number {
  const days = Object.keys(p.knownByDay).sort();
  return days.length === 0 ? 0 : p.knownByDay[days[days.length - 1]!]!;
}

/** Words that became known in the last seven days: today's count less the latest count from a week ago or more. */
export function wordsThisWeek(p: Progress, now: number): number {
  const weekAgo = addDays(dayKey(now), -7);
  const before = Object.keys(p.knownByDay).filter((d) => d <= weekAgo).sort();
  const base = before.length === 0 ? 0 : p.knownByDay[before[before.length - 1]!]!;
  return Math.max(0, knownNow(p) - base);
}

const MIN_SHOWN_FOR_ESTIMATE = 10;

/**
 * An estimate: of the French shown over a seven-day stretch, the share that was already known. Null until
 * enough has been shown to say anything. `weeksAgo` 0 is the last seven days, 1 the seven before that.
 */
export function understoodPct(p: Progress, now: number, weeksAgo = 0): number | null {
  const today = dayKey(now);
  let shown = 0;
  let known = 0;
  for (let i = weeksAgo * 7; i < weeksAgo * 7 + 7; i++) {
    const day = p.understoodByDay[addDays(today, -i)];
    if (day) {
      shown += day.shown;
      known += day.known;
    }
  }
  return shown < MIN_SHOWN_FOR_ESTIMATE ? null : Math.round((known / shown) * 100);
}

/** How the estimate moved since the week before, or null if either week is missing. */
export function understoodDelta(p: Progress, now: number): number | null {
  const now0 = understoodPct(p, now, 0);
  const before = understoodPct(p, now, 1);
  return now0 === null || before === null ? null : now0 - before;
}

export const questsLeft = (p: Progress): number => p.quests.items.filter((q) => q.progress < q.target).length;
export const questDone = (q: Quest): boolean => q.progress >= q.target;

/** Quests, with the day's reset applied, ready to show. */
export const currentQuests = (p: Progress, now: number): Quest[] => ensureCurrent(p, now).quests.items;

export function isWilting(w: SavedWord, now: number): boolean {
  return now - (w.lastReviewed ?? w.savedAt) >= WILT_DAYS * DAY_MS;
}

export const wiltingWords = (p: Progress, now: number): SavedWord[] =>
  p.saved.filter((w) => isWilting(w, now)).sort((a, b) => (a.lastReviewed ?? a.savedAt) - (b.lastReviewed ?? b.savedAt));

// ---- Changing it ----

export const wordKey = (w: { french: string; english: string }): string => unitKey(w.french, w.english);

/** Saves a word from the hover card. Saving the same word twice does nothing. */
export function saveWord(p: Progress, word: { french: string; english: string }, now: number): { progress: Progress; added: boolean } {
  if (p.saved.some((w) => wordKey(w) === wordKey(word))) return { progress: p, added: false };
  let next = ensureCurrent(p, now);
  next = { ...next, saved: [...next.saved, { french: word.french, english: word.english, savedAt: now, lastReviewed: null }] };
  next = withQuest(next, 'save', (q) => ({ ...q, progress: Math.min(q.target, q.progress + 1) }));
  return { progress: noteWords(next), added: true };
}

/** An answer in an end-of-episode quick check. Only right answers count toward the quest. */
export function recordCheck(p: Progress, correct: boolean, now: number, word?: { french: string; english: string }): Progress {
  let next = ensureCurrent(p, now);
  if (word) next = applyCheck(next, word, correct, now);
  if (correct) next = markCheckStar(next, dayKey(now));
  return correct ? withQuest(next, 'check', (q) => ({ ...q, progress: Math.min(q.target, q.progress + 1) })) : next;
}

export function claimQuest(p: Progress, id: QuestId, now: number): { progress: Progress; claimed: number } {
  const next = ensureCurrent(p, now);
  const quest = next.quests.items.find((q) => q.id === id);
  if (!quest || quest.claimed || !questDone(quest)) return { progress: next, claimed: 0 };
  const paid = withQuest({ ...next, gems: next.gems + quest.reward }, id, (q) => ({ ...q, claimed: true }));
  return { progress: paid, claimed: quest.reward };
}

/**
 * Collects the month's prize once 15 hours are watched. If the accessory has been won or bought some other
 * way in the meantime, it is paid as gems instead, so nobody is given something they already have.
 */
export function claimChallenge(p: Progress, now: number): { progress: Progress; prize: AccessoryId | 'gems' | null; gems: number } {
  const next = ensureCurrent(p, now);
  const c = next.challenge;
  if (c.claimed || !challengeDone(c)) return { progress: next, prize: null, gems: 0 };
  if (c.prize !== 'gems' && !next.owned.includes(c.prize)) {
    const item = itemById(c.prize);
    return {
      progress: { ...next, owned: [...next.owned, c.prize], wearing: { ...next.wearing, [item.slot]: c.prize }, challenge: { ...c, claimed: true } },
      prize: c.prize,
      gems: 0,
    };
  }
  return { progress: { ...next, gems: next.gems + PRIZE_GEMS, challenge: { ...c, claimed: true } }, prize: 'gems', gems: PRIZE_GEMS };
}

/** The Wardrobe tag text for something that has to be won or reached, such as "Watch 15 h · 9/15 h". */
export function unlockLabel(p: Progress, id: AccessoryId): { text: string; progress?: string } | null {
  const item = itemById(id);
  if (p.owned.includes(id) || item.price !== undefined) return null;
  if (item.level !== undefined) return { text: `Lvl ${item.level}` };
  if (p.challenge.prize === id) {
    const hours = Math.round((Math.min(p.challenge.secs, CHALLENGE_SECS) / 3600) * 10) / 10;
    return { text: 'Watch 15 h', progress: `${Number.isInteger(hours) ? hours : hours.toFixed(1)}/15 h` };
  }
  return { text: 'Win a challenge' };
}

export function tapItem(p: Progress, id: AccessoryId, now: number): TapResult {
  const current = ensureCurrent(p, now);
  const label = unlockLabel(current, id);
  const item = itemById(id);
  const where = label ? `${label.text.replace('Watch ', '')}${label.progress ? ` (${label.progress})` : ''}` : '';
  return tapAccessory(current, id, `${item.name} unlocks at ${where}`);
}

/** Finishing a watering round: the words reviewed are fresh again, and two minutes go toward today's goal. */
export function completeWatering(p: Progress, results: { word: SavedWord; gotIt: boolean }[], now: number): Progress {
  const byKey = new Map(results.map((r) => [wordKey(r.word), r.gotIt] as const));
  const saved = p.saved.map((w) => {
    const gotIt = byKey.get(wordKey(w));
    if (gotIt === undefined) return w;
    // A word that didn't stick wilts again a day later, so it comes back sooner.
    return { ...w, lastReviewed: gotIt ? now : now - (WILT_DAYS - 1) * DAY_MS };
  });
  // Each answer also moves the word's strength.
  const strengthened = results.reduce((acc, r) => applyCheck(acc, r.word, r.gotIt, now), { ...p, saved });
  return addActive(strengthened, WATER_SECS, now, false);
}

export function setOnboarding(p: Progress, answers: Partial<Onboarding>, now: number): Progress {
  const before = p.onboarding;
  const onboarding: Onboarding = { language: 'fr', levelId: 'none', startHour: 0, goalMin: DEFAULT_GOAL_MIN, nudge: true, services: DEFAULT_SERVICES, step: 0, done: false, ...before, ...answers };
  // Going back and answering again never loses how far they got, and finishing means every card is done.
  onboarding.step = answers.done ? ONBOARDING_CARDS : Math.max(before?.step ?? 0, answers.step ?? 0);
  let next: Progress = { ...p, onboarding };
  // A changed goal changes today's goal quest target too.
  if (answers.goalMin !== undefined) {
    next = ensureCurrent(next, now);
    next = withQuest(next, 'goal', (q) => ({ ...q, target: onboarding.goalMin, progress: Math.min(onboarding.goalMin, secsToday(next, now) / 60) }));
  }
  return next;
}

/** A language that isn't available yet was tapped: remember it so demand can be seen. */
export function registerInterest(p: Progress, language: string): Progress {
  return p.waitlist.includes(language) ? p : { ...p, waitlist: [...p.waitlist, language] };
}

export const markHowItWorksSeen = (p: Progress): Progress => (p.seen.howItWorks ? p : { ...p, seen: { ...p.seen, howItWorks: true } });

// Stars on the Journey map, streak freezes, and the milestone celebrations (V10Journey, V8Milestone).
//
// A milestone happens (100 words saved, a 7-day streak, a new level or stage) and waits in `milestones.pending`;
// the popup shows the first one the next time it opens, once, and then it is gone. Rewards are given when the
// milestone happens. The amounts and the streak freeze rules are first guesses: the designs only show the
// "+50 gems", "+1 streak freeze" and "+100 gems" labels.
import { daysBetween } from './dates';
import { levelInfo, STAGE_NAMES, stageForLevel, type Stage } from './levels';
import { CATALOG } from './wardrobe';
import type { Progress } from './types';
import type { Streak } from './streak';

export type MilestoneKind = 'words100' | 'streak7' | 'level';

export interface Milestone {
  kind: MilestoneKind;
  /** The level reached, for "level". */
  level?: number;
  /** The stage entered, when this level starts one. */
  stage?: Stage;
}

export interface Milestones {
  pending: Milestone[];
  /** One-time milestones already given, like "words100". */
  done: string[];
}

export interface LevelRecord {
  /** The day the level was reached. */
  day: string;
  /** The daily goal was met on that day. */
  goal: boolean;
  /** A quick check was aced while this was the current level. */
  check: boolean;
}

export const emptyMilestones = (): Milestones => ({ pending: [], done: [] });

/** Gems for each kind of milestone. */
export const MILESTONE_GEMS = { words100: 50, level: 0, stage: 100 } as const;
/** The most streak freezes held: 2 on the free plan, 5 on Pro. */
export const FREEZE_CAP = 2;
export const FREEZE_CAP_PRO = 5;
export const STREAK_MILESTONE = 7;
export const WORDS_MILESTONE = 100;

const push = (p: Progress, m: Milestone): Progress => ({ ...p, milestones: { ...p.milestones, pending: [...p.milestones.pending, m] } });

// ---- Streak, with freezes ----

/** The streak after the daily goal is met on `day`. A freeze covers a day that was missed. */
export function streakAfterGoal(s: Streak, day: string): Streak {
  const freezes = s.freezes ?? 0;
  if (s.lastDay === day) return s;
  if (s.lastDay === null) return { count: 1, lastDay: day, freezes };
  const missed = daysBetween(s.lastDay, day) - 1;
  if (missed <= 0) return { count: s.count + 1, lastDay: day, freezes };
  if (missed <= freezes) return { count: s.count + 1, lastDay: day, freezes: freezes - missed };
  return { count: 1, lastDay: day, freezes };
}

/** Whether the streak still stands today: done today or yesterday, or the missed days are covered by freezes. */
export function streakAlive(s: Streak, today: string): boolean {
  return s.lastDay !== null && daysBetween(s.lastDay, today) <= 1 + (s.freezes ?? 0);
}

/** A 7-day streak gives a freeze, up to the most that can be held. */
export function noteStreak(p: Progress, before: Streak): Progress {
  if (p.streak.count !== STREAK_MILESTONE || before.count === STREAK_MILESTONE) return p;
  // Earned up to the most anyone can hold; the free plan's lower limit is applied when the record is saved.
  const freezes = Math.min(FREEZE_CAP_PRO, (p.streak.freezes ?? 0) + 1);
  return push({ ...p, streak: { ...p.streak, freezes } }, { kind: 'streak7' });
}

// ---- Levels and stars ----

/**
 * Called after time was added: records the levels just reached (with the day, for the goal star), queues the
 * level-up celebration and gives its gems. Several levels at once give one celebration, for the highest.
 */
export function recordLevels(p: Progress, levelBefore: number, day: string): Progress {
  const after = levelInfo(p.totalSecs).level;
  if (after <= levelBefore) return p;
  const levels = { ...p.levels };
  for (let l = Math.max(2, levelBefore + 1); l <= after; l++) levels[String(l)] = { day, goal: false, check: false };
  const stage = stageForLevel(after);
  const newStage = stage !== stageForLevel(levelBefore) ? stage : undefined;
  const gems = newStage ? MILESTONE_GEMS.stage : MILESTONE_GEMS.level;
  // Level-ups that pile up before the popup is opened make one celebration, for the highest level.
  const last = p.milestones.pending.at(-1);
  const stageToShow = newStage ?? (last?.kind === 'level' ? last.stage : undefined);
  const milestone: Milestone = { kind: 'level', level: after, ...(stageToShow ? { stage: stageToShow } : {}) };
  const base = { ...p, levels, gems: p.gems + gems };
  if (last?.kind === 'level') return { ...base, milestones: { ...base.milestones, pending: [...base.milestones.pending.slice(0, -1), milestone] } };
  return push(base, milestone);
}

/** The daily goal was met today: every level reached today gets its goal star. */
export function markGoalStars(p: Progress, day: string): Progress {
  let changed = false;
  const levels: Record<string, LevelRecord> = {};
  for (const [l, r] of Object.entries(p.levels)) {
    if (r.day === day && !r.goal) {
      levels[l] = { ...r, goal: true };
      changed = true;
    } else levels[l] = r;
  }
  return changed ? { ...p, levels } : p;
}

/** A quick check was aced: the level they are on gets its check star. */
export function markCheckStar(p: Progress, day: string): Progress {
  const level = levelInfo(p.totalSecs).level;
  const key = String(level);
  const record = p.levels[key] ?? { day, goal: false, check: false };
  return record.check ? p : { ...p, levels: { ...p.levels, [key]: { ...record, check: true } } };
}

/** Stars on a level circle: 0 if not reached, otherwise 1 for reaching it, plus the goal star and the check star. */
export function starsOf(p: Progress, level: number): 0 | 1 | 2 | 3 {
  if (level > levelInfo(p.totalSecs).level) return 0;
  const r = p.levels[String(level)];
  return (1 + (r?.goal ? 1 : 0) + (r?.check ? 1 : 0)) as 1 | 2 | 3;
}

// ---- Words ----

/** 100 words saved: a one-time celebration with gems. */
export function noteWords(p: Progress): Progress {
  if (p.saved.length < WORDS_MILESTONE || p.milestones.done.includes('words100')) return p;
  const marked = { ...p, gems: p.gems + MILESTONE_GEMS.words100, milestones: { ...p.milestones, done: [...p.milestones.done, 'words100'] } };
  return push(marked, { kind: 'words100' });
}

// ---- Showing them ----

export const pendingMilestone = (p: Progress): Milestone | null => p.milestones.pending[0] ?? null;

/** The popup showed the first one: it is gone. */
export function dismissMilestone(p: Progress): Progress {
  return p.milestones.pending.length === 0 ? p : { ...p, milestones: { ...p.milestones, pending: p.milestones.pending.slice(1) } };
}

export interface MilestoneCopy {
  /** The words in the black pill. */
  big: string;
  /** The line after it. */
  line: string;
  sub: string;
  /** The reward chip, empty if there is no reward. */
  reward: string;
  /** The colour of the screen: the three kinds each have their own. */
  tone: 'sun' | 'tangerine' | 'lilac';
  /** What the Share button copies. */
  share: string;
}

const STAGE_SUB: Record<Stage, string> = {
  seed: '',
  sprout: 'You catch common phrases now.',
  bud: 'You follow simple scenes now.',
  bloom: 'You follow most scenes now. Headphones are waiting in your wardrobe.',
  full: 'You follow almost everything now.',
};

/** What a level's chest holds, if it has one ("Sunglasses are waiting in your wardrobe."). */
export function chestAt(level: number): string | null {
  const item = CATALOG.find((i) => i.level === level);
  return item ? item.name : null;
}

export function milestoneCopy(m: Milestone, languageName: string): MilestoneCopy {
  if (m.kind === 'words100') {
    return { big: '100 words', line: 'saved', sub: 'Every one came from a show you watched. Your flower grew a new leaf.', reward: `+${MILESTONE_GEMS.words100} gems`, tone: 'sun', share: `I saved 100 ${languageName} words from shows I watched.` };
  }
  if (m.kind === 'streak7') {
    return { big: '7 days', line: 'in a row', sub: `A full week of ${languageName}. You also earned a streak freeze for the days life gets busy.`, reward: '+1 streak freeze', tone: 'tangerine', share: `I watched ${languageName} 7 days in a row.` };
  }
  const level = m.level ?? 1;
  if (m.stage) {
    const name = STAGE_NAMES[m.stage];
    return { big: name, line: 'unlocked', sub: STAGE_SUB[m.stage], reward: `+${MILESTONE_GEMS.stage} gems`, tone: 'lilac', share: `My ${languageName} flower reached ${name}.` };
  }
  const chest = chestAt(level);
  return {
    big: `Level ${level}`,
    line: 'reached',
    sub: chest ? `${chest} is waiting in your wardrobe.` : 'Every minute you watch grows your flower.',
    reward: '',
    tone: 'lilac',
    share: `I reached level ${level} in ${languageName}.`,
  };
}

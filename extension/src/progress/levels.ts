// Levels. A level is time spent watching in the language being learned (Journey screen, V10Journey). The first
// hour counts in 15-minute steps so the first levels come quickly, then it is one level per extra hour:
// level 2 at 15 min, 3 at 30 min, 4 at 45 min, 5 at 1 h, 6 at 2 h, 11 at 7 h.
// This is engagement progress. It is separate from the language level (the S6r "hour") that decides how much of
// the language appears.

export type Stage = 'seed' | 'sprout' | 'bud' | 'bloom' | 'full';

export const MAX_LEVEL = 300;

/** Seconds of watching at which a level is reached. */
export function secsForLevel(level: number): number {
  if (level <= 1) return 0;
  return level <= 5 ? (level - 1) * 15 * 60 : (level - 4) * 3600;
}

/** Flower stage from a level: Seed 1-4, Sprout 5-14, Bud 15-39, Bloom 40-99, Full bloom 100 and up. */
export function stageForLevel(level: number): Stage {
  return level >= 100 ? 'full' : level >= 40 ? 'bloom' : level >= 15 ? 'bud' : level >= 5 ? 'sprout' : 'seed';
}

export const STAGE_NAMES: Record<Stage, string> = { seed: 'Seed', sprout: 'Sprout', bud: 'Bud', bloom: 'Bloom', full: 'Full bloom' };

/** The first level of each stage, for the Journey map. */
export const STAGE_STARTS: Record<Stage, number> = { seed: 1, sprout: 5, bud: 15, bloom: 40, full: 100 };

export interface LevelInfo {
  level: number;
  stage: Stage;
  /** Seconds watched inside this level, and what this level takes in total. */
  into: number;
  needs: number;
  /** Seconds still to go for the next level. */
  left: number;
  /** 0 to 1 through this level. */
  fraction: number;
}

/** The level for a total of seconds watched. */
export function levelInfo(totalSecs: number): LevelInfo {
  const secs = Math.max(0, totalSecs);
  let level = 1;
  while (level < MAX_LEVEL && secs >= secsForLevel(level + 1)) level++;
  const start = secsForLevel(level);
  const needs = secsForLevel(level + 1) - start;
  const into = secs - start;
  return { level, stage: stageForLevel(level), into, needs, left: Math.max(0, needs - into), fraction: Math.min(1, into / needs) };
}

/** Whole minutes still to watch, rounded up, for "40 min to Lvl 12". */
export const minutesLeft = (info: LevelInfo): number => Math.max(1, Math.ceil(info.left / 60));

/** Hours of watching until a level, for "Bloom in ~6 h". */
export function hoursToLevel(totalSecs: number, level: number): number {
  return Math.max(0, secsForLevel(level) - totalSecs) / 3600;
}

// XP and levels. This is engagement progress: how much the learner has watched. It is separate from the
// language level (the S6r "hour") that decides how much French appears.
//
// The curve is a placeholder to tune with real use. It is set so level 14 needs 500 XP to reach 15, and at
// 10 XP a minute Bloom (level 20) is about six hours of watching from level 14, matching the Journey screen.

export type Stage = 'seed' | 'sprout' | 'bud' | 'bloom' | 'full';

export const XP_PER_MINUTE = 10;
export const MAX_LEVEL = 100;

/** XP needed to get from this level to the next. */
export const xpToNext = (level: number): number => Math.round(100 + (400 / 13) * (level - 1));

/** Flower stage from a level: Seed 1-4, Sprout 5-9, Bud 10-19, Bloom 20-29, Full bloom 30 and up. */
export function stageForLevel(level: number): Stage {
  return level >= 30 ? 'full' : level >= 20 ? 'bloom' : level >= 10 ? 'bud' : level >= 5 ? 'sprout' : 'seed';
}

export const STAGE_NAMES: Record<Stage, string> = { seed: 'Seed', sprout: 'Sprout', bud: 'Bud', bloom: 'Bloom', full: 'Full bloom' };

/** The first level of each stage, for the Journey path. */
export const STAGE_STARTS: Record<Stage, number> = { seed: 1, sprout: 5, bud: 10, bloom: 20, full: 30 };

export interface LevelInfo {
  level: number;
  stage: Stage;
  /** XP earned inside this level, and what this level needs in total. */
  into: number;
  needs: number;
  /** XP still to go for the next level. */
  left: number;
  /** 0 to 1 through this level. */
  fraction: number;
}

export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  let rest = Math.max(0, Math.floor(xp));
  while (level < MAX_LEVEL && rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  const needs = xpToNext(level);
  return { level, stage: stageForLevel(level), into: rest, needs, left: Math.max(0, needs - rest), fraction: Math.min(1, rest / needs) };
}

/** Total XP at the start of a level. */
export function xpAtLevel(level: number): number {
  let total = 0;
  for (let l = 1; l < level; l++) total += xpToNext(l);
  return total;
}

/** Roughly how many hours of watching until a level, for "Bloom in ~6 h". */
export function hoursToLevel(xp: number, level: number): number {
  return Math.max(0, xpAtLevel(level) - xp) / (XP_PER_MINUTE * 60);
}

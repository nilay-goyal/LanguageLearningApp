// A short description of one language's progress, for the language switcher: "Lvl 11 · Sprout · 342 words".
import { knownNow } from './progress';
import { levelInfo, STAGE_NAMES } from './levels';
import type { Progress } from './types';

export interface LanguageSummary {
  level: number;
  stage: string;
  words: number;
  text: string;
}

export function languageSummary(p: Progress): LanguageSummary {
  const { level, stage } = levelInfo(p.totalSecs);
  const words = knownNow(p);
  const stageName = STAGE_NAMES[stage];
  return { level, stage: stageName, words, text: `Lvl ${level} · ${stageName} · ${words} ${words === 1 ? 'word' : 'words'}` };
}

/** A language they have set up: onboarding was finished for it. */
export const isStarted = (p: Progress): boolean => !!p.onboarding?.done;

// One streak across all languages (V9LangSwitcher: "One streak for all of them. Each has its own flower."). Each
// language keeps its own record, but the streak in them all must agree, so a day watched in Spanish keeps a
// streak that was built in French. The background script merges before applying an action and copies the result
// to the other records afterwards.
import type { Progress } from './types';

export type Streak = Progress['streak'];

/** The streak that stands: the one most recently kept, and the longer one if two were kept on the same day. */
export function mergeStreaks(streaks: Streak[]): Streak {
  let best: Streak = { count: 0, lastDay: null, freezes: 0 };
  for (const s of streaks) {
    const newer = s.lastDay !== null && (best.lastDay === null || s.lastDay > best.lastDay);
    const tie = s.lastDay !== null && s.lastDay === best.lastDay && s.count > best.count;
    if (newer || tie) best = { count: s.count, lastDay: s.lastDay, freezes: s.freezes ?? 0 };
  }
  return best;
}

export const sameStreak = (a: Streak, b: Streak): boolean => a.count === b.count && a.lastDay === b.lastDay && (a.freezes ?? 0) === (b.freezes ?? 0);

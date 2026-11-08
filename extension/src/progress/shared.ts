// Applying an action when there is more than one language's record: the action goes to its own language, and the
// streak, which is shared, is carried between the records. Pure, so the background script stays a thin wrapper.
import type { Language } from '../languages';
import { type Action, type ActionResult, applyAction } from './actions';
import { mergeStreaks, sameStreak } from './streak';
import type { Progress } from './types';

export type Records = Partial<Record<Language, Progress>>;

/**
 * `records` holds each language's saved record (already read through `normalise`); `fresh` is the empty record to
 * start from if this language has none yet. Returns the records that changed and must be written.
 */
export function applyShared(records: Records, language: Language, fresh: Progress, action: Action, now: number): { writes: Records; result: ActionResult } {
  const streak = mergeStreaks(Object.values(records).map((r) => r!.streak));
  // The language starts from the streak that stands, so a day watched here keeps what was built in another.
  const { progress, result } = applyAction({ ...(records[language] ?? fresh), streak }, action, now);
  const writes: Records = { [language]: progress };
  for (const [other, record] of Object.entries(records) as [Language, Progress][]) {
    if (other !== language && !sameStreak(record.streak, progress.streak)) writes[other] = { ...record, streak: progress.streak };
  }
  return { writes, result };
}

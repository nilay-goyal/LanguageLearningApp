// Applying an action when there is more than one language's record: the action goes to its own language, and the
// streak, which is shared, is carried between the records. Pure, so the background script stays a thin wrapper.
import type { Language } from '../languages';
import { type Action, type ActionResult, applyAction } from './actions';
import type { Plan } from '../account';
import { FREEZE_CAP } from './milestones';
import { mergeStreaks, sameStreak } from './streak';
import { CATALOG } from './wardrobe';
import type { Progress } from './types';

export type Records = Partial<Record<Language, Progress>>;

/**
 * What the plan allows: the free plan holds at most 2 streak freezes, and Pro has every wardrobe item.
 * (Saved words are not cut on the free plan: nothing the learner saved is ever thrown away.)
 */
export function withPlan(p: Progress, plan: Plan): Progress {
  let next = p;
  if (plan === 'free' && (next.streak.freezes ?? 0) > FREEZE_CAP) next = { ...next, streak: { ...next.streak, freezes: FREEZE_CAP } };
  if (plan === 'pro') {
    const missing = CATALOG.map((i) => i.id).filter((id) => !next.owned.includes(id));
    if (missing.length > 0) next = { ...next, owned: [...next.owned, ...missing] };
  }
  return next;
}

/**
 * `records` holds each language's saved record (already read through `normalise`); `fresh` is the empty record to
 * start from if this language has none yet. Returns the records that changed and must be written.
 */
export function applyShared(records: Records, language: Language, fresh: Progress, action: Action, now: number, plan: Plan = 'free'): { writes: Records; result: ActionResult } {
  const streak = mergeStreaks(Object.values(records).map((r) => r!.streak));
  // The language starts from the streak that stands, so a day watched here keeps what was built in another.
  const applied = applyAction({ ...(records[language] ?? fresh), streak }, action, now);
  const progress = withPlan(applied.progress, plan);
  const result = applied.result;
  const writes: Records = { [language]: progress };
  for (const [other, record] of Object.entries(records) as [Language, Progress][]) {
    if (other !== language && !sameStreak(record.streak, progress.streak)) writes[other] = { ...record, streak: progress.streak };
  }
  return { writes, result };
}

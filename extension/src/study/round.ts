// The pure parts of a recall check: which items to ask, what to record, and the score line.
// No answers are shown during the study, so the result is a count and nothing more.

import type { ExposureBucket, Grade, TelemetryEvent } from '../../../shared/protocol';
import { BASELINE_WORDS } from './baseline';
import { type CheckItem, emptyStore, type ExposureStore, MIN_SHOWN_ITEMS, pickCheckItems, shownItemCount } from './exposure';
import { mulberry } from './testing';
import type { Due, Usage } from './usage';

export type Phase = 'baseline0' | 'baseline14' | 'check' | 'followup';

export interface RoundItem {
  id: string;
  french: string;
  gold: string;
  bucket: ExposureBucket;
  count: number;
  sinceLastDays: number | null;
  sinceFirstDays: number | null;
  phase: Phase;
}

export interface Answered extends RoundItem {
  answer: string;
  grade: Grade;
  ms: number;
}

export const PHASES: Phase[] = ['baseline0', 'baseline14', 'check', 'followup'];
export const isPhase = (value: unknown): value is Phase => PHASES.includes(value as Phase);

/** The phase the panel offers when the page is opened without one. */
export function phaseForDue(due: Due | null): Phase | null {
  return due === 'baseline14' ? 'baseline14' : due === 'followup' ? 'followup' : due === 'recall' ? 'check' : null;
}

function baselineItems(phase: Phase, rand: () => number): RoundItem[] {
  const words = [...BASELINE_WORDS];
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [words[i], words[j]] = [words[j]!, words[i]!];
  }
  return words.map((w) => ({ id: `baseline:${w.french}`, french: w.french, gold: w.gold, bucket: 'baseline', count: 0, sinceLastDays: null, sinceFirstDays: null, phase }));
}

function recallItems(phase: Phase, store: ExposureStore, now: number, rand: () => number): RoundItem[] {
  if (shownItemCount(store) < MIN_SHOWN_ITEMS) return [];
  return pickCheckItems(store, now, rand).map((item: CheckItem) => ({ ...item, phase }));
}

/** The items for a phase. Day 14 asks the word list first and then the recall items. */
export function buildRound(phase: Phase, store: ExposureStore | undefined, now: number, rand: () => number = mulberry(now)): RoundItem[] {
  const exposure = store ?? emptyStore();
  if (phase === 'baseline0') return baselineItems('baseline0', rand);
  if (phase === 'baseline14') return [...baselineItems('baseline14', rand), ...recallItems('check', exposure, now, rand)];
  return recallItems(phase, exposure, now, rand);
}

export function toEvent(item: Answered, n: number): TelemetryEvent {
  return {
    kind: 'recall',
    phase: item.phase,
    n,
    bucket: item.bucket,
    count: item.count,
    sinceLastDays: item.sinceLastDays === null ? null : Math.round(item.sinceLastDays * 100) / 100,
    sinceFirstDays: item.sinceFirstDays === null ? null : Math.round(item.sinceFirstDays * 100) / 100,
    grade: item.grade,
    ms: Math.min(3_600_000, Math.max(0, Math.round(item.ms))),
  };
}

/** "You remembered 7 of 12", counting a close answer as remembered. Never says which ones. */
export function scoreLine(answered: Answered[]): string {
  const asked = answered.filter((a) => a.bucket !== 'baseline');
  if (asked.length === 0) return 'Thanks. That is recorded.';
  const got = asked.filter((a) => a.grade === 'correct' || a.grade === 'close').length;
  return `You remembered ${got} of ${asked.length}.`;
}

/** What the tester's usage record becomes once a round is finished. */
export function afterRound(usage: Usage, phase: Phase, answered: Answered[], now: number): Usage {
  const ranCheck = answered.some((a) => a.phase === 'check' || a.phase === 'followup');
  const next: Usage = { ...usage };
  if (phase === 'baseline0') next.baseline0Done = true;
  if (phase === 'baseline14') next.baseline14Done = true;
  if (phase === 'followup') next.followUpDone = true;
  if (ranCheck) {
    next.lastCheckAt = now;
    next.checksDone = usage.checksDone + 1;
    next.secsSinceCheck = 0;
  }
  return next;
}

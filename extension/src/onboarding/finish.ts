// "Finish setting up": what the popup shows instead of Home when onboarding was closed part-way (V18_07).
// Which rows are ticked, which card the button reopens, and the line under the headline all come from how far
// the learner got (`onboarding.step`, the number of cards finished).
import type { Progress } from '../progress/types';

export interface SetupRow {
  label: string;
  done: boolean;
}

/** One row per card that asks something. Card 1 (the hook) asks nothing, so the rows start at card 2. */
const ROWS = ['Language', 'Where you watch', 'Your level', 'Daily goal'];

/** The rows to show, ticked as far as the learner got. */
export function setupRows(p: Progress): SetupRow[] {
  const step = p.onboarding?.step ?? 0;
  return ROWS.map((label, i) => ({ label, done: step >= i + 2 }));
}

/** The card the button reopens: the first one not finished. */
export function nextCard(p: Progress): number {
  const rows = setupRows(p);
  const first = rows.findIndex((r) => !r.done);
  return first < 0 ? rows.length + 1 : first + 2;
}

/** The line under the headline (V18 wording), worded for how far they got. */
export function setupLine(rows: SetupRow[]): string {
  const done = rows.filter((r) => r.done).length;
  const tail = 'A few quick questions and you can start watching.';
  if (done === 0) return `You haven't started yet. ${tail}`;
  return `You're ${done * 2 === rows.length ? 'halfway' : 'part-way'} through setup. ${tail}`;
}

/** Whether the popup should show this instead of Home: setup isn't finished. */
export const needsSetup = (p: Progress): boolean => !p.onboarding?.done;

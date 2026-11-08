// "Finish setting up": what the popup shows instead of Home when onboarding was closed part-way (V10FinishSetup).
// Which rows are ticked, which card the button reopens, and the line under the headline all come from how far
// the learner got (`onboarding.step`, the number of cards finished).
import type { Progress } from '../progress/types';

export interface SetupRow {
  label: string;
  done: boolean;
}

/** One row per card that asks something. Card 1 (the hook) asks nothing, so the rows start at card 2. */
const ROWS = ['Language', 'Where you watch', 'Your level', 'Daily goal', 'Your path', 'Save your plan'];

/**
 * The rows to show, ticked as far as the learner got. "Save your plan" is only there when accounts are on, and is
 * ticked once they have signed in.
 */
export function setupRows(p: Progress, accounts: boolean, signedIn = false): SetupRow[] {
  const step = p.onboarding?.step ?? 0;
  return ROWS.slice(0, accounts ? 6 : 5).map((label, i) => ({ label, done: accounts && i === 5 ? signedIn : step >= i + 2 }));
}

/** The card the button reopens: the first one not finished. */
export function nextCard(p: Progress, accounts: boolean, signedIn = false): number {
  const rows = setupRows(p, accounts, signedIn);
  const first = rows.findIndex((r) => !r.done);
  return first < 0 ? rows.length + 1 : first + 2;
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

/** The line under the headline, worded for how much is left. */
export function setupLine(rows: SetupRow[]): string {
  const done = rows.filter((r) => r.done).length;
  const left = rows.length - done;
  const questions = `${WORDS[left] ?? left} quick ${left === 1 ? 'question' : 'questions'}`;
  if (done === 0) return `You haven't started yet. ${questions} and it starts growing.`;
  return `You're ${done * 2 === rows.length ? 'halfway' : 'part-way'} through setup. ${questions} and it starts growing.`;
}

/** Whether the popup should show this instead of Home: setup isn't finished, or with accounts on, nobody is signed in. */
export const needsSetup = (p: Progress, accounts = false, signedIn = false): boolean => !p.onboarding?.done || (accounts && !signedIn);

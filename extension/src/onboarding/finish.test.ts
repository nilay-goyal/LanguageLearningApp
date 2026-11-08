import { describe, expect, it } from 'vitest';
import { newProgress, setOnboarding } from '../progress/progress';
import { needsSetup, nextCard, setupLine, setupRows } from './finish';

const NOW = new Date(2026, 10, 6, 12).getTime();
const at = (step: number) => setOnboarding(newProgress(NOW), { step }, NOW);

describe('finish setting up', () => {
  it('shows it until onboarding is done, including before any card was answered', () => {
    expect(needsSetup(newProgress(NOW))).toBe(true);
    expect(needsSetup(at(3))).toBe(true);
    expect(needsSetup(setOnboarding(newProgress(NOW), { done: true }, NOW))).toBe(false);
  });

  it('ticks a row for each card finished and reopens the first one not finished', () => {
    expect(setupRows(at(0), false).map((r) => r.done)).toEqual([false, false, false, false]);
    expect(nextCard(at(0), false)).toBe(2);
    // Hook done: language is next.
    expect(nextCard(at(1), false)).toBe(2);
    // Language, services and level done: the daily goal card (5) is next, as in the design.
    const three = at(4);
    expect(setupRows(three, false).map((r) => r.done)).toEqual([true, true, true, false]);
    expect(nextCard(three, false)).toBe(5);
  });

  it('has a last row, "Save your plan", only when accounts are on, ticked once they have signed in', () => {
    expect(setupRows(at(5), false)).toHaveLength(4);
    const rows = setupRows(at(5), true);
    expect(rows).toHaveLength(5);
    expect(rows.at(-1)).toEqual({ label: 'Save your plan', done: false });
    expect(nextCard(at(5), true)).toBe(6);
    expect(setupRows(at(5), true, true).at(-1)!.done).toBe(true);
  });

  it('words the line for how much is left, using the design wording for the halfway point', () => {
    expect(setupLine(setupRows(at(0), false))).toBe("You haven't started yet. Four quick questions and it starts growing.");
    expect(setupLine(setupRows(at(3), false))).toBe("You're halfway through setup. Two quick questions and it starts growing.");
    expect(setupLine(setupRows(at(4), false))).toBe("You're part-way through setup. One quick question and it starts growing.");
    expect(setupLine(setupRows(at(4), true))).toBe("You're part-way through setup. Two quick questions and it starts growing.");
  });
});

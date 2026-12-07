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
    expect(setupRows(at(0)).map((r) => r.done)).toEqual([false, false, false, false]);
    expect(nextCard(at(0))).toBe(2);
    // Hook done: language is next.
    expect(nextCard(at(1))).toBe(2);
    // Language, services and level done: the daily goal card (5) is next, as in the design.
    const three = at(4);
    expect(setupRows(three).map((r) => r.done)).toEqual([true, true, true, false]);
    expect(nextCard(three)).toBe(5);
  });

  it('has four rows, one for each card that asks something, and no sign-up row', () => {
    expect(setupRows(at(5))).toHaveLength(4);
    expect(setupRows(at(5)).map((r) => r.label)).toEqual(['Language', 'Where you watch', 'Your level', 'Daily goal']);
  });

  it('words the line with the V18 wording, "halfway" at the midpoint', () => {
    expect(setupLine(setupRows(at(0)))).toBe("You haven't started yet. A few quick questions and you can start watching.");
    expect(setupLine(setupRows(at(3)))).toBe("You're halfway through setup. A few quick questions and you can start watching.");
    expect(setupLine(setupRows(at(4)))).toBe("You're part-way through setup. A few quick questions and you can start watching.");
  });
});

import { describe, expect, it } from 'vitest';
import { isAction } from './actions';
import { newProgress, saveWord } from './progress';
import type { Progress } from './types';
import { applyAction } from './actions';
import {
  applyCheck,
  applyHover,
  applySeen,
  CHECK_GAIN,
  DECAY_PER_WEEK,
  keyOfWord,
  MAX_WORDS,
  SEEN_DAY_CAP,
  STEP_AT,
  strengthOf,
  wordCounts,
  wordRows,
} from './words';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOV6 = at(2026, 11, 6);
const DAY = 24 * 3600 * 1000;
const plage = { french: 'la plage', english: 'the beach' };
const gare = { french: 'la gare', english: 'station' };

const strength = (p: Progress, w = plage, now = NOV6) => strengthOf(p.words[keyOfWord(w)]!, now);

describe('word strength', () => {
  it('starts Fading the first time a word is shown, and counts each showing', () => {
    const p = applySeen(newProgress(NOV6), [{ ...plage, n: 2 }], NOV6);
    const w = p.words[keyOfWord(plage)]!;
    expect(w.seen).toBe(2);
    expect(strength(p)).toBe(1);
  });

  it('rises each day it is seen without a look-up, but a day never counts for more than its limit', () => {
    let p = applySeen(newProgress(NOV6), [{ ...plage, n: 50 }], NOV6);
    // Fifty showings in one episode are worth one day's limit, not fifty.
    expect(p.words[keyOfWord(plage)]!.score).toBeCloseTo(SEEN_DAY_CAP, 5);
    expect(strength(p)).toBe(2);
    p = applySeen(p, [{ ...plage, n: 50 }], NOV6 + 1000);
    expect(p.words[keyOfWord(plage)]!.score).toBeCloseTo(SEEN_DAY_CAP, 5);
    // The next day it can rise again.
    p = applySeen(p, [{ ...plage, n: 50 }], NOV6 + DAY);
    p = applySeen(p, [{ ...plage, n: 50 }], NOV6 + 2 * DAY);
    p = applySeen(p, [{ ...plage, n: 50 }], NOV6 + 3 * DAY);
    expect(strengthOf(p.words[keyOfWord(plage)]!, NOV6 + 3 * DAY)).toBe(3);
  });

  it('goes down when hovered to look it up, never below zero', () => {
    let p = applySeen(newProgress(NOV6), [{ ...plage, n: 50 }], NOV6);
    expect(strength(p)).toBe(2);
    p = applyHover(p, plage, NOV6);
    expect(strength(p)).toBe(1);
    p = applyHover(applyHover(p, plage, NOV6), plage, NOV6);
    expect(p.words[keyOfWord(plage)]!.score).toBe(0);
    expect(p.words[keyOfWord(plage)]!.seen).toBeGreaterThan(50);
  });

  it('a right answer in a quick check strengthens it a lot, a wrong one weakens it', () => {
    let p = applyCheck(newProgress(NOV6), plage, true, NOV6);
    expect(p.words[keyOfWord(plage)]!.score).toBe(CHECK_GAIN);
    expect(strength(p)).toBe(2);
    p = applyCheck(applyCheck(p, plage, true, NOV6), plage, true, NOV6);
    expect(strength(p)).toBe(4);
    p = applyCheck(p, plage, false, NOV6);
    expect(p.words[keyOfWord(plage)]!.score).toBe(CHECK_GAIN * 3 - 1);
  });

  it('fades by a point for each week it is not seen', () => {
    const p = applyCheck(applyCheck(applyCheck(newProgress(NOV6), plage, true, NOV6), plage, true, NOV6), plage, true, NOV6);
    expect(strength(p, plage, NOV6)).toBe(4);
    expect(strength(p, plage, NOV6 + 6 * DAY)).toBe(4);
    expect(strength(p, plage, NOV6 + 7 * DAY)).toBe(3);
    expect(strength(p, plage, NOV6 + 28 * DAY)).toBe(2);
    expect(strength(p, plage, NOV6 + 70 * DAY)).toBe(1);
    expect(DECAY_PER_WEEK).toBe(1);
    expect(STEP_AT).toEqual([1, 3, 6]);
  });
});

describe('the word list', () => {
  const build = () => {
    let p = newProgress(NOV6);
    p = applySeen(p, [{ ...plage, n: 3 }, { ...gare, n: 1 }, { french: 'génial', english: 'brilliant', n: 1 }], NOV6);
    p = applyCheck(p, { french: 'génial', english: 'brilliant' }, true, NOV6);
    p = applyCheck(p, { french: 'génial', english: 'brilliant' }, true, NOV6);
    p = saveWord(p, plage, NOV6).progress;
    return p;
  };

  it('lists the weakest first', () => {
    const rows = wordRows(build(), 'seen', NOV6);
    // Shown once, shown three times, and shown once then got right twice in a check (still short of Known).
    expect(rows.map((r) => [r.french, r.strength])).toEqual([['la gare', 1], ['la plage', 2], ['génial', 3]]);
    expect(rows.find((r) => r.french === 'la plage')).toMatchObject({ saved: true, seen: 3 });
  });

  it('has a saved tab with only the starred words, and a saved word with no record yet still appears', () => {
    const p = build();
    expect(wordRows(p, 'saved', NOV6).map((r) => r.french)).toEqual(['la plage']);
    const legacy = saveWord({ ...newProgress(NOV6), words: {} }, gare, NOV6).progress;
    expect(wordRows(legacy, 'saved', NOV6)).toEqual([{ french: 'la gare', english: 'station', seen: 1, strength: 1, saved: true }]);
    expect(wordCounts(p)).toEqual({ seen: 3, saved: 1 });
    expect(wordCounts(legacy)).toEqual({ seen: 1, saved: 1 });
  });

  it('keeps no more than the limit, dropping the weakest and never a saved word', () => {
    let p = saveWord(newProgress(NOV6), { french: 'à garder', english: 'to keep' }, NOV6).progress;
    const many = Array.from({ length: MAX_WORDS + 50 }, (_, i) => ({ french: `mot${i}`, english: `word${i}`, n: 1 }));
    p = applySeen(p, many, NOV6);
    p = applySeen(p, [{ french: 'à garder', english: 'to keep', n: 1 }], NOV6);
    expect(Object.keys(p.words).length).toBeLessThanOrEqual(MAX_WORDS);
    expect(p.words[keyOfWord({ french: 'à garder', english: 'to keep' })]).toBeDefined();
  });
});

describe('word actions', () => {
  it('a watch report carries the words shown, and a hover and a check move their strength', () => {
    let p = newProgress(NOV6);
    p = applyAction(p, { type: 'watch', secs: 30, words: [{ ...plage, n: 40 }] }, NOV6).progress;
    expect(strength(p)).toBe(2);
    p = applyAction(p, { type: 'hover', ...plage }, NOV6).progress;
    expect(strength(p)).toBe(1);
    p = applyAction(p, { type: 'check', correct: true, ...plage }, NOV6).progress;
    expect(strength(p)).toBe(2);
  });

  it('checks the new fields before they touch the record', () => {
    expect(isAction({ type: 'watch', secs: 30, words: [{ french: 'a', english: 'b', n: 2 }] })).toBe(true);
    expect(isAction({ type: 'watch', secs: 30, words: [{ french: 'a', english: 'b', n: 0 }] })).toBe(false);
    expect(isAction({ type: 'watch', secs: 30, words: 'x' })).toBe(false);
    expect(isAction({ type: 'watch', secs: 30, words: Array.from({ length: 201 }, () => ({ french: 'a', english: 'b', n: 1 })) })).toBe(false);
    expect(isAction({ type: 'hover', french: 'a', english: 'b' })).toBe(true);
    expect(isAction({ type: 'hover', french: '', english: 'b' })).toBe(false);
    expect(isAction({ type: 'check', correct: true, french: 'a', english: 'b' })).toBe(true);
    expect(isAction({ type: 'check', correct: true })).toBe(true);
    expect(isAction({ type: 'check', correct: true, french: 5 })).toBe(false);
  });
});

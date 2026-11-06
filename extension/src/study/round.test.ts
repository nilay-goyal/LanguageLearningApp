import { describe, expect, it } from 'vitest';
import { BASELINE_WORDS } from './baseline';
import { emptyStore, recordShown } from './exposure';
import { type Answered, afterRound, buildRound, phaseForDue, scoreLine, toEvent } from './round';
import { normaliseInvite, inviteLooksValid } from './setup';
import { mulberry } from './testing';
import { newUsage } from './usage';

const NOW = Date.UTC(2026, 10, 20);

function storeWith(count: number) {
  const store = emptyStore();
  for (let i = 0; i < count; i++) recordShown(store, { french: `mot${i}`, english: `word${i}`, lemmas: [`mot${i}`] }, NOW - 3 * 86400000);
  return store;
}

const answered = (grade: Answered['grade'], bucket: Answered['bucket'] = '25+', phase: Answered['phase'] = 'check'): Answered => ({
  id: 'x', french: 'f', gold: 'g', bucket, count: 30, sinceLastDays: 3, sinceFirstDays: 9, phase, answer: 'a', grade, ms: 1200,
});

describe('building a round', () => {
  it('day 0 asks the twenty baseline words, each once', () => {
    const items = buildRound('baseline0', undefined, NOW, mulberry(1));
    expect(items).toHaveLength(BASELINE_WORDS.length);
    expect(new Set(items.map((i) => i.french)).size).toBe(BASELINE_WORDS.length);
    expect(items.every((i) => i.bucket === 'baseline' && i.phase === 'baseline0')).toBe(true);
  });

  it('day 14 asks the baseline first and then the recall items', () => {
    const items = buildRound('baseline14', storeWith(12), NOW, mulberry(2));
    expect(items.slice(0, 20).every((i) => i.phase === 'baseline14')).toBe(true);
    expect(items.slice(20).every((i) => i.phase === 'check')).toBe(true);
    expect(items.length).toBeGreaterThan(20);
  });

  it('a recall check has nothing to ask until enough words have been shown', () => {
    expect(buildRound('check', storeWith(2), NOW)).toEqual([]);
    expect(buildRound('check', undefined, NOW)).toEqual([]);
    expect(buildRound('check', storeWith(10), NOW).length).toBeGreaterThan(0);
  });

  it('maps what is due to a page phase', () => {
    expect(phaseForDue('recall')).toBe('check');
    expect(phaseForDue('baseline14')).toBe('baseline14');
    expect(phaseForDue('followup')).toBe('followup');
    expect(phaseForDue(null)).toBeNull();
  });
});

describe('recording a round', () => {
  it('keeps no text in the event', () => {
    const event = toEvent({ ...answered('correct'), french: 'secret phrase', gold: 'secret meaning', answer: 'secret answer' }, 3);
    expect(JSON.stringify(event)).not.toMatch(/secret/);
    expect(event).toMatchObject({ kind: 'recall', phase: 'check', n: 3, bucket: '25+', grade: 'correct' });
  });

  it('scores right and close answers as remembered, and says nothing about which', () => {
    const line = scoreLine([answered('correct'), answered('close'), answered('wrong'), answered('noidea')]);
    expect(line).toBe('You remembered 2 of 4.');
  });

  it('gives no score for the baseline', () => {
    expect(scoreLine([answered('correct', 'baseline', 'baseline0')])).toBe('Thanks. That is recorded.');
  });

  it('a baseline does not count as a recall check, but a recall check does', () => {
    const usage = newUsage(NOW - 5 * 86400000);
    usage.secsSinceCheck = 4000;
    const base = afterRound(usage, 'baseline0', [answered('correct', 'baseline', 'baseline0')], NOW);
    expect(base.baseline0Done).toBe(true);
    expect(base.checksDone).toBe(0);
    expect(base.secsSinceCheck).toBe(4000);

    const check = afterRound(usage, 'check', [answered('correct')], NOW);
    expect(check.checksDone).toBe(1);
    expect(check.lastCheckAt).toBe(NOW);
    expect(check.secsSinceCheck).toBe(0);
  });

  it('day 14 marks the baseline done and also counts the recall part', () => {
    const next = afterRound(newUsage(NOW), 'baseline14', [answered('correct', 'baseline', 'baseline14'), answered('wrong')], NOW);
    expect(next.baseline14Done).toBe(true);
    expect(next.checksDone).toBe(1);
  });
});

describe('invite codes', () => {
  it('drops spaces and dashes and upper-cases', () => {
    expect(normaliseInvite(' ab3d-9k2 x ')).toBe('AB3D9K2X');
  });

  it('rejects codes that are too short or long', () => {
    expect(inviteLooksValid('ABC')).toBe(false);
    expect(inviteLooksValid('ABCDEFGH')).toBe(true);
    expect(inviteLooksValid('A'.repeat(41))).toBe(false);
  });
});

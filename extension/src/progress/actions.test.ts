import { describe, expect, it } from 'vitest';
import { applyAction, isAction } from './actions';
import { newProgress } from './progress';

const NOW = new Date(2026, 10, 6, 21).getTime();
const DAY = 24 * 3600 * 1000;

describe('applyAction', () => {
  it('applies a watch, then saves and claims, returning what the page needs', () => {
    let p = newProgress(NOW);
    p = applyAction(p, { type: 'watch', secs: 20 * 60 }, NOW).progress;
    const claim = applyAction(p, { type: 'claimQuest', id: 'goal' }, NOW);
    expect(claim.result.gems).toBe(10);
    expect(claim.progress.gems).toBe(10);

    const first = applyAction(claim.progress, { type: 'save', french: 'raté', english: 'missed' }, NOW);
    expect(first.result.added).toBe(true);
    expect(applyAction(first.progress, { type: 'save', french: 'raté', english: 'missed' }, NOW).result.added).toBe(false);
  });

  it('says what a tapped accessory did', () => {
    const p = newProgress(NOW);
    expect(applyAction(p, { type: 'tapItem', id: 'beret' }, NOW).result.message).toBe('Took off the beret');
  });

  it('matches watering results to the saved words by key, ignoring ones that are not saved', () => {
    let p = newProgress(NOW);
    p = applyAction(p, { type: 'save', french: 'raté', english: 'missed' }, NOW).progress;
    const later = NOW + 5 * DAY;
    const done = applyAction(
      p,
      { type: 'water', results: [{ french: 'Raté', english: 'missed', gotIt: true }, { french: 'inconnu', english: 'unknown', gotIt: true }] },
      later,
    ).progress;
    expect(done.saved[0]!.lastReviewed).toBe(later);
    expect(done.saved).toHaveLength(1);
  });

  it('saves onboarding answers and language interest', () => {
    let p = applyAction(newProgress(NOW), { type: 'onboarding', answers: { goalMin: 30, levelId: 'basic', startHour: 80 } }, NOW).progress;
    p = applyAction(p, { type: 'interest', language: 'es' }, NOW).progress;
    expect(p.onboarding).toMatchObject({ goalMin: 30, levelId: 'basic', startHour: 80 });
    expect(p.waitlist).toEqual(['es']);
  });
});

describe('isAction', () => {
  it('accepts well-formed actions', () => {
    expect(isAction({ type: 'watch', secs: 30 })).toBe(true);
    expect(isAction({ type: 'claimQuest', id: 'goal' })).toBe(true);
    expect(isAction({ type: 'onboarding', answers: { goalMin: 20 } })).toBe(true);
    expect(isAction({ type: 'interest', language: 'es' })).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isAction(null)).toBe(false);
    expect(isAction({ type: 'nope' })).toBe(false);
    expect(isAction({ type: 'watch', secs: -1 })).toBe(false);
    expect(isAction({ type: 'watch', secs: 99999 })).toBe(false);
    expect(isAction({ type: 'watch', secs: NaN })).toBe(false);
    expect(isAction({ type: 'claimQuest', id: 'other' })).toBe(false);
    expect(isAction({ type: 'tapItem', id: 'hoverboard' })).toBe(false);
    expect(isAction({ type: 'save', french: '', english: 'x' })).toBe(false);
    expect(isAction({ type: 'onboarding', answers: { gems: 9999 } })).toBe(false);
    expect(isAction({ type: 'interest', language: 'Spanish' })).toBe(false);
  });
});

describe('watch details', () => {
  it('accepts a path and counts, and rejects anything odd', () => {
    expect(isAction({ type: 'watch', secs: 30, path: '/watch/80192098', shown: 12, known: 3, knownWords: 40 })).toBe(true);
    expect(isAction({ type: 'watch', secs: 30, path: 'https://evil.example/watch/1' })).toBe(false);
    expect(isAction({ type: 'watch', secs: 30, path: '/watch/abc' })).toBe(false);
    expect(isAction({ type: 'watch', secs: 30, shown: -1 })).toBe(false);
    expect(isAction({ type: 'watch', secs: 30, shown: 1.5 })).toBe(false);
    expect(isAction({ type: 'watch', secs: 30, knownWords: 1e9 })).toBe(false);
  });

  it('passes the details through to the record', () => {
    const p = applyAction(newProgress(NOW), { type: 'watch', secs: 60, path: '/watch/5', shown: 10, known: 4, knownWords: 7 }, NOW).progress;
    expect(p.lastWatch).toBe('/watch/5');
    expect(p.knownByDay[Object.keys(p.knownByDay)[0]!]).toBe(7);
    expect(Object.values(p.understoodByDay)[0]).toEqual({ shown: 10, known: 4 });
  });
});

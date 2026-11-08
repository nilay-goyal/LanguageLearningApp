import { describe, expect, it } from 'vitest';
import {
  ACTIVE_LANGUAGE_KEY,
  isLanguage,
  LANGUAGE_INFO,
  LANGUAGES,
  learnerKey,
  LEGACY_LEARNER_KEY,
  LEGACY_PROGRESS_KEY,
  migrateLegacy,
  pickVoice,
  progressKey,
} from './languages';

describe('languages', () => {
  it('knows every language the API offers, with its name, speech and copy', () => {
    for (const code of LANGUAGES) {
      const info = LANGUAGE_INFO[code];
      expect(info.code).toBe(code);
      expect(info.name).toMatch(/^[A-Z][a-z]+$/);
      expect(info.native.length).toBeGreaterThan(2);
      expect(info.speech.length).toBeGreaterThan(0);
      expect(Object.values(info.levelLines).every((line) => line.length > 3)).toBe(true);
      expect(info.profile.courseHours).toBe(600);
    }
  });

  it('recognises a language code and nothing else', () => {
    expect(isLanguage('fr')).toBe(true);
    expect(isLanguage('es')).toBe(true);
    expect(isLanguage('de')).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
    expect(isLanguage(7)).toBe(false);
  });

  it('keeps each language\'s data under its own keys', () => {
    expect(progressKey('fr')).toBe('progress:fr');
    expect(progressKey('es')).toBe('progress:es');
    expect(learnerKey('es')).toBe('learner:es');
    expect(new Set([progressKey('fr'), progressKey('es'), learnerKey('fr'), learnerKey('es')]).size).toBe(4);
  });
});

describe('picking a voice', () => {
  const voices = [{ lang: 'en-US' }, { lang: 'es-ES' }, { lang: 'es_MX' }, { lang: 'fr-CA' }, { lang: 'fr-FR' }];

  it('prefers Latin American Spanish, then any Spanish', () => {
    expect(pickVoice(voices, 'es')).toEqual({ lang: 'es_MX' });
    expect(pickVoice([{ lang: 'es-419' }, { lang: 'es-MX' }], 'es')).toEqual({ lang: 'es-419' });
    expect(pickVoice([{ lang: 'en-US' }, { lang: 'es-ES' }], 'es')).toEqual({ lang: 'es-ES' });
  });

  it('prefers France French, then any French', () => {
    expect(pickVoice(voices, 'fr')).toEqual({ lang: 'fr-FR' });
    expect(pickVoice([{ lang: 'fr-CA' }], 'fr')).toEqual({ lang: 'fr-CA' });
  });

  it('says there is no voice rather than speaking the wrong language', () => {
    expect(pickVoice([{ lang: 'en-US' }, { lang: 'de-DE' }], 'es')).toBeNull();
    expect(pickVoice([], 'fr')).toBeNull();
    expect(pickVoice([{ lang: 'esperanto' }], 'es')).toBeNull();
  });
});

describe('moving old data under the French keys', () => {
  it('moves progress and the learner, drops the old keys and makes French active', () => {
    const out = migrateLegacy({ [LEGACY_PROGRESS_KEY]: { xp: 5 }, [LEGACY_LEARNER_KEY]: { wordsParsed: 9 } });
    expect(out.set).toEqual({ 'progress:fr': { xp: 5 }, 'learner:fr': { wordsParsed: 9 }, [ACTIVE_LANGUAGE_KEY]: 'fr' });
    expect(out.remove.sort()).toEqual(['learner', 'progress']);
  });

  it('never overwrites data that is already under the new key', () => {
    const out = migrateLegacy({ [LEGACY_PROGRESS_KEY]: { xp: 1 }, 'progress:fr': { xp: 99 }, [ACTIVE_LANGUAGE_KEY]: 'es' });
    expect(out.set).toEqual({});
    expect(out.remove).toEqual(['progress']);
  });

  it('does nothing for a fresh install, and nothing the second time', () => {
    expect(migrateLegacy({})).toEqual({ set: {}, remove: [] });
    expect(migrateLegacy({ 'progress:fr': {}, 'learner:fr': {}, [ACTIVE_LANGUAGE_KEY]: 'fr' })).toEqual({ set: {}, remove: [] });
  });

  it('moves only what exists', () => {
    const out = migrateLegacy({ [LEGACY_LEARNER_KEY]: { wordsParsed: 3 } });
    expect(out.set).toEqual({ 'learner:fr': { wordsParsed: 3 }, [ACTIVE_LANGUAGE_KEY]: 'fr' });
    expect(out.remove).toEqual(['learner']);
  });
});

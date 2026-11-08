// The languages a learner can pick: what each is called, how it is spoken and cased, which speed-limit
// profile it uses, and the copy that differs from one to the next. Everything language-specific the
// extension needs is here, so the rest of the code asks for the active language instead of assuming French.
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../../shared/protocol';
import { FRENCH, type LanguageProfile, SPANISH } from './engine/constants';
import { COLOR } from './ui/tokens';

export { LANGUAGE_NAMES, LANGUAGES, type Language };

export const DEFAULT_LANGUAGE: Language = 'fr';

export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);

/** The four answers on the "how much do you know" card, in each language's terms. */
export interface LevelLines {
  none: string;
  few: string;
  basic: string;
  shows: string;
}

export interface LanguageInfo {
  code: Language;
  /** In English: "French". */
  name: string;
  /** In the language itself: "Français". */
  native: string;
  /** Two letters in the circle on the language switcher. */
  short: string;
  /** The colour of that circle. */
  color: string;
  /** For upper-casing a word: a capital in French or Spanish follows that language's rules. */
  locale: string;
  /** Voices to try for pronunciation, best first. A bare code such as "es" matches any voice in that language. */
  speech: string[];
  profile: LanguageProfile;
  levelLines: LevelLines;
}

export const LANGUAGE_INFO: Record<Language, LanguageInfo> = {
  fr: {
    code: 'fr',
    name: LANGUAGE_NAMES.fr,
    native: 'Français',
    short: 'FR',
    color: COLOR.tangerine,
    locale: 'fr',
    speech: ['fr-FR', 'fr'],
    profile: FRENCH,
    levelLines: { none: 'Bonjour is about it', few: 'I could order a croissant', basic: 'I get by on holiday', shows: 'With subtitles, mostly' },
  },
  es: {
    code: 'es',
    name: LANGUAGE_NAMES.es,
    native: 'Español',
    short: 'ES',
    color: COLOR.sun,
    locale: 'es',
    // Latin American Spanish first, then any Spanish voice.
    speech: ['es-419', 'es-MX', 'es-US', 'es'],
    profile: SPANISH,
    // The wording is the design's (V8LevelSpanish).
    levelLines: { none: 'Hola is about it', few: 'I could order tapas', basic: 'I get by on holiday', shows: 'With subtitles, mostly' },
  },
};

/** The best installed voice for a language, or null if the browser has none for it. */
export function pickVoice<T extends { lang: string }>(voices: T[], language: Language): T | null {
  const lower = voices.map((v) => ({ v, tag: v.lang.toLowerCase().replace('_', '-') }));
  for (const want of LANGUAGE_INFO[language].speech) {
    const wanted = want.toLowerCase();
    const exact = lower.find((x) => x.tag === wanted);
    if (exact) return exact.v;
    // A bare code like "es" means any voice for the language.
    if (!wanted.includes('-')) {
      const any = lower.find((x) => x.tag === wanted || x.tag.startsWith(`${wanted}-`));
      if (any) return any.v;
    }
  }
  return null;
}

// ---- Where each language's data lives ----

/** Which language is being learned right now. */
export const ACTIVE_LANGUAGE_KEY = 'activeLanguage';
export const progressKey = (language: Language) => `progress:${language}`;
export const learnerKey = (language: Language) => `learner:${language}`;

/** Before there were two languages, progress and the learner were stored under these plain names. They were French. */
export const LEGACY_PROGRESS_KEY = 'progress';
export const LEGACY_LEARNER_KEY = 'learner';

/**
 * Moves data saved before there were two languages under the French keys. Nothing is overwritten: if a French
 * key already has data, the old one is simply dropped. Returns what to write and what to remove.
 */
export function migrateLegacy(stored: Record<string, unknown>): { set: Record<string, unknown>; remove: string[] } {
  const set: Record<string, unknown> = {};
  const remove: string[] = [];
  for (const [old, now] of [
    [LEGACY_PROGRESS_KEY, progressKey('fr')],
    [LEGACY_LEARNER_KEY, learnerKey('fr')],
  ] as const) {
    if (stored[old] === undefined) continue;
    remove.push(old);
    if (stored[now] === undefined) set[now] = stored[old];
  }
  // Someone who had data was learning French, so that is the language that stays active.
  if (remove.length > 0 && stored[ACTIVE_LANGUAGE_KEY] === undefined) set[ACTIVE_LANGUAGE_KEY] = 'fr';
  return { set, remove };
}

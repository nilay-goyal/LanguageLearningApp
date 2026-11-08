// Reading the progress record and sending actions to the background script, for pages and the Netflix tab.
// Each language has its own record, and one setting says which language is being learned.
import { ACTIVE_LANGUAGE_KEY, DEFAULT_LANGUAGE, isLanguage, type Language, progressKey } from '../languages';
import { PROGRESS_MESSAGE } from '../settings';
import type { Action, ActionResult } from './actions';
import { DEFAULT_SERVICES, ensureCurrent, newProgress, ONBOARDING_CARDS } from './progress';
import type { Progress } from './types';

/** The saved record, with today's quests and this month's challenge brought up to date. Nothing is written. */
export function normalise(stored: unknown, now = Date.now()): Progress {
  const fresh = newProgress(now);
  // Anything added since a record was saved gets its starting value, so older records keep working.
  let p = stored && typeof stored === 'object' && (stored as Progress).version === 1 ? ({ ...fresh, ...(stored as Progress) } as Progress) : fresh;
  // Onboarding answers saved before services and steps existed: whoever finished is on the last card.
  if (p.onboarding) {
    const o = p.onboarding;
    p = { ...p, onboarding: { ...o, services: Array.isArray(o.services) ? o.services : DEFAULT_SERVICES, step: typeof o.step === 'number' ? o.step : o.done ? ONBOARDING_CARDS : 0 } };
  }
  return ensureCurrent(p, now);
}

/** The language being learned. Before anything is chosen it is French. */
export async function loadActiveLanguage(): Promise<Language> {
  const stored = await browser.storage.local.get(ACTIVE_LANGUAGE_KEY);
  const value = stored[ACTIVE_LANGUAGE_KEY];
  return isLanguage(value) ? value : DEFAULT_LANGUAGE;
}

/** A language's record (the active language's, if none is named). */
export async function loadProgress(language?: Language, now = Date.now()): Promise<Progress> {
  const which = language ?? (await loadActiveLanguage());
  const key = progressKey(which);
  const stored = await browser.storage.local.get(key);
  return normalise(stored[key], now);
}

/**
 * Asks the background script to apply an action. Name the language so that switching language in the middle of
 * an episode can't send it to the wrong record. Resolves to an empty result if it can't be reached.
 */
export async function sendAction(action: Action, language?: Language): Promise<ActionResult> {
  try {
    return ((await browser.runtime.sendMessage({ type: PROGRESS_MESSAGE, action, ...(language ? { language } : {}) })) as ActionResult | undefined) ?? {};
  } catch {
    return {};
  }
}

/**
 * Calls back with the active language's record now, and again every time it changes, including when the active
 * language itself changes. Returns a function that stops listening.
 */
export function watchProgress(callback: (progress: Progress, language: Language) => void): () => void {
  let language: Language = DEFAULT_LANGUAGE;
  let stopped = false;
  const load = async () => {
    language = await loadActiveLanguage();
    const progress = await loadProgress(language);
    if (!stopped) callback(progress, language);
  };
  void load();
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area !== 'local' || stopped) return;
    if (changes[ACTIVE_LANGUAGE_KEY]) {
      void load();
      return;
    }
    const change = changes[progressKey(language)];
    if (change) callback(normalise(change.newValue), language);
  };
  browser.storage.onChanged.addListener(listener);
  return () => {
    stopped = true;
    browser.storage.onChanged.removeListener(listener);
  };
}

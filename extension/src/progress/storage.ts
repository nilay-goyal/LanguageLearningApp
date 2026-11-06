// Reading the progress record and sending actions to the background script, for pages and the Netflix tab.
import { PROGRESS_KEY, PROGRESS_MESSAGE } from '../settings';
import type { Action, ActionResult } from './actions';
import { ensureCurrent, newProgress } from './progress';
import type { Progress } from './types';

/** The saved record, with today's quests and this month's challenge brought up to date. Nothing is written. */
export function normalise(stored: unknown, now = Date.now()): Progress {
  const fresh = newProgress(now);
  // Anything added since a record was saved gets its starting value, so older records keep working.
  const p = stored && typeof stored === 'object' && (stored as Progress).version === 1 ? ({ ...fresh, ...(stored as Progress) } as Progress) : fresh;
  return ensureCurrent(p, now);
}

export async function loadProgress(now = Date.now()): Promise<Progress> {
  const stored = await browser.storage.local.get(PROGRESS_KEY);
  return normalise(stored[PROGRESS_KEY], now);
}

/** Asks the background script to apply an action. Resolves to an empty result if it can't be reached. */
export async function sendAction(action: Action): Promise<ActionResult> {
  try {
    return ((await browser.runtime.sendMessage({ type: PROGRESS_MESSAGE, action })) as ActionResult | undefined) ?? {};
  } catch {
    return {};
  }
}

/** Calls back with the progress record now and every time it changes. Returns a function that stops listening. */
export function watchProgress(callback: (progress: Progress) => void): () => void {
  void loadProgress().then(callback);
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local' && changes[PROGRESS_KEY]) callback(normalise(changes[PROGRESS_KEY].newValue));
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

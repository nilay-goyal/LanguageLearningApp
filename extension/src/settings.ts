// Keys in chrome.storage.local, and the messages between the parts of the extension.

/** Whether the extension is switched on. Missing means on. */
export const ENABLED_KEY = 'enabled';
export const isEnabledValue = (value: unknown) => value !== false;

/** Multiplies target density: 0.75 gentle, 1 balanced, 1.2 immersive. */
export const PACE_KEY = 'pace';
/** The three paces: gentler, as designed, and more. The end-of-episode rating and Settings both move between them. */
export const PACE_STEPS = [0.75, 1, 1.2];
/** Skip the tick gate, for test stages (see EngineOptions.ignoreTicks). */
export const RELAX_TICKS_KEY = 'relaxTicks';
/** A request from the dev panel to move the learner: { hour, reset, nonce }. */
export const JUMP_KEY = 'jump';
/** What last stopped the caption layer, for the panel: "time · message". */
export const LAST_ERROR_KEY = 'lastError';
/** Development only: { url, token } to use instead of the built-in API settings. */
export const API_OVERRIDE_KEY = 'apiOverride';

// ---- Tester study ----
/** The tester's invite code, upper-case letters and digits only. */
export const INVITE_KEY = 'inviteCode';
/** Set once the welcome page is finished: { consentedAt, startHour }. */
export const SETUP_KEY = 'setup';
/** What the learner has been shown (see study/exposure.ts). */
export const EXPOSURE_KEY = 'exposure';
/** Keys of French units this tester reported, so they never see them again. */
export const REPORTED_KEY = 'reportedUnits';
/** How much they have used it, and when checks are due (see study/usage.ts). */
export const USAGE_KEY = 'usage';
/** Events waiting to be sent. */
export const EVENT_QUEUE_KEY = 'eventQueue';
/** The version of the consent text the tester agreed to. */
export const CONSENT_VERSION = '1';

export interface Setup {
  consentedAt: number;
  startHour: number;
}

export interface JumpRequest {
  hour: number;
  reset: boolean;
  nonce: number;
}

export interface TabStatus {
  /** Whether an episode's subtitles have been captured. */
  lines: number;
  translated: number;
  stopped: string | null;
  running: boolean;
  /** The extension is installed but not set up yet, so Netflix is left alone. */
  needsSetup: boolean;
}

/** Sent from the panel to the Netflix tab. */
export const EXPORT_LINES_MESSAGE = 'subtitle-learning:export-lines';
/** The panel asks the Netflix tab how it's doing. */
export const STATUS_MESSAGE = 'subtitle-learning:status';
/** Development only: a command from the page, so test tools can reach the session. */
export const DEV_COMMAND_MESSAGE = 'subtitle-learning:dev';

// Sent to the background script, which holds the invite code and talks to the server.
export const TRANSLATE_MESSAGE = 'subtitle-learning:translate';
export const EVENTS_MESSAGE = 'subtitle-learning:events';
export const REPORT_MESSAGE = 'subtitle-learning:report';
export const GRADE_MESSAGE = 'subtitle-learning:grade';
export const VERIFY_MESSAGE = 'subtitle-learning:verify';
export const DELETE_MESSAGE = 'subtitle-learning:delete';

// ---- Product: progress and the game layer ----
// The learner's progress record and saved learner state are kept per language (see src/languages.ts: progressKey,
// learnerKey). The progress record is written only by the background script.
/** A page sends the background script an action to apply to the progress record. */
export const PROGRESS_MESSAGE = 'subtitle-learning:progress';
/** The Netflix tab asks the background script for a word's meaning (the hover card). */
export const LOOKUP_MESSAGE = 'subtitle-learning:lookup';

// ---- Preferences (the Settings screen) ----
/** What the learner has chosen in Settings, kept on this computer. */
export const PREFS_KEY = 'prefs';

export interface Prefs {
  /** Pause the video while a word's card is open. */
  pauseOnHover: boolean;
  /** Show the translated words in a warm tint, so they stand out. */
  tint: boolean;
  /** The share of words that switch goes up by itself as more words are known. Off: it stays where it is. */
  autoMix: boolean;
}

export const DEFAULT_PREFS: Prefs = { pauseOnHover: true, tint: true, autoMix: true };

/** Reads whatever was stored, keeping only what is a proper choice. */
export function normalisePrefs(value: unknown): Prefs {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const pick = (key: keyof Prefs) => (typeof v[key] === 'boolean' ? (v[key] as boolean) : DEFAULT_PREFS[key]);
  return { pauseOnHover: pick('pauseOnHover'), tint: pick('tint'), autoMix: pick('autoMix') };
}

export async function loadPrefs(): Promise<Prefs> {
  return normalisePrefs((await browser.storage.local.get(PREFS_KEY))[PREFS_KEY]);
}

export const savePrefs = (prefs: Prefs): Promise<void> => browser.storage.local.set({ [PREFS_KEY]: prefs });

/** Calls back with the preferences now and each time they change. Returns a function that stops listening. */
export function watchPrefs(callback: (prefs: Prefs) => void): () => void {
  void loadPrefs().then(callback);
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local' && changes[PREFS_KEY]) callback(normalisePrefs(changes[PREFS_KEY].newValue));
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

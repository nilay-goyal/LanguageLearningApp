// Keys in chrome.storage.local, and the messages between the parts of the extension.

/** Whether the extension is switched on. Missing means on. */
export const ENABLED_KEY = 'enabled';
export const isEnabledValue = (value: unknown) => value !== false;

/** Saved learner state. */
export const LEARNER_KEY = 'learner';
/** Multiplies target density: 0.75 gentle, 1 balanced, 1.2 immersive. */
export const PACE_KEY = 'pace';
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
/** The learner's progress record (see src/progress). Written only by the background script. */
export const PROGRESS_KEY = 'progress';
/** A page sends the background script an action to apply to the progress record. */
export const PROGRESS_MESSAGE = 'subtitle-learning:progress';
/** The Netflix tab asks the background script for a word's meaning (the hover card). */
export const LOOKUP_MESSAGE = 'subtitle-learning:lookup';

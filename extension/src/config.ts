// Build modes. "development" is for working on it, "preview" is the product exactly as a person would get it, with
// accounts and the paid plan switched on so every screen can be seen, "tester" is the invite-only study build,
// "tester-test" is the tester build with the test hooks the automated tests need, and anything else (the default)
// is the product for the store.

const MODE = import.meta.env.MODE;

/** The study build asks for an invite code and stays off until its welcome page is finished. */
/** The development build, with its tools (the developer panel, the label on the video, the gallery). */
export const IS_DEV = MODE === 'development';

export const IS_TESTER = MODE === 'tester' || MODE === 'tester-test';

/**
 * Accounts and the paid plan. The screens are built and work in the "preview" build, against a
 * stand-in that keeps the account on this computer (src/account.ts): nobody is signed in with Google and nothing is
 * charged. The store build leaves them off, because a required sign-up with no service behind it would lock
 * everyone out. Phase 6 replaces the stand-in with real sign-in and billing and turns this on for the store.
 * It shows the sign-up card at the end of onboarding, the "Add a language" row with its Pro tag, the Pro sheet,
 * and the plan in Settings.
 */
export const ACCOUNTS_ENABLED = MODE === 'preview';

/** The website, once there is one. Terms and Privacy open it; until then the links are empty and do nothing. */
export const SITE_URL = '';

/** The translation service. The address is public: it holds no secret. */
export const API_URL = 'https://subtitle-learning-api.subtitle-learning-api.workers.dev';

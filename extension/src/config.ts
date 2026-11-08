// Build modes. "development" is for working on it, "tester" is the invite-only study build, "tester-test" is
// the tester build with the test hooks the automated tests need, and anything else (the default) is the product.

const MODE = import.meta.env.MODE;

/** The study build asks for an invite code and stays off until its welcome page is finished. */
export const IS_TESTER = MODE === 'tester' || MODE === 'tester-test';

/**
 * Accounts and the paid plan (Phase 6) are designed and built but switched off: without a service behind them, a
 * required sign-up would lock everyone out. Turn this on when sign-in and billing exist. It shows the sign-up card at
 * the end of onboarding, the "Add a language" row with its Pro tag, and the Pro sheet.
 */
export const ACCOUNTS_ENABLED = false;

/** The plan, until billing exists: everyone is on the free plan. */
export const PLAN: 'free' | 'pro' = 'free';

/** The translation service. The address is public: it holds no secret. */
export const API_URL = 'https://subtitle-learning-api.subtitle-learning-api.workers.dev';

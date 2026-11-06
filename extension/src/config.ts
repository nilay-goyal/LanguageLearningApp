// Build modes. "development" is for working on it, "tester-test" is the tester build with
// the test hooks the automated tests need, and "tester" (or the default) is what testers get.

/** The translation service. The address is public: it holds no secret. */
export const API_URL = 'https://subtitle-learning-api.subtitle-learning-api.workers.dev';

/** Tester builds ask for an invite code and are left off until the welcome page is finished. */
export const IS_TESTER = import.meta.env.MODE !== 'development';

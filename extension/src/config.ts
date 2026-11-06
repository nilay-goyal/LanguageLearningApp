// Build modes. "development" is for working on it, "tester" is the invite-only study build, "tester-test" is
// the tester build with the test hooks the automated tests need, and anything else (the default) is the product.

const MODE = import.meta.env.MODE;

/** The study build asks for an invite code and stays off until its welcome page is finished. */
export const IS_TESTER = MODE === 'tester' || MODE === 'tester-test';

/** The translation service. The address is public: it holds no secret. */
export const API_URL = 'https://subtitle-learning-api.subtitle-learning-api.workers.dev';

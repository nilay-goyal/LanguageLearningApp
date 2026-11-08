// The account and the plan. THIS IS A STAND-IN until Phase 6: "signing in" keeps an account on this computer and
// nothing is sent to Google or charged. It exists so the sign-up card, the Pro sheet and Settings can be used from
// start to finish. Phase 6 replaces `signInStandIn` and `startTrial` with real Google sign-in and Stripe billing;
// everything that reads the account (`loadAccount`, `watchAccount`, `planOf`) stays the same.
//
// The store build leaves accounts off (see ACCOUNTS_ENABLED in config.ts), so nobody gets this stand-in.

export const ACCOUNT_KEY = 'account';
export const TRIAL_DAYS = 7;
const DAY_MS = 24 * 3600 * 1000;

export type Plan = 'free' | 'pro';
export type SignInMethod = 'google' | 'email';

export interface Account {
  method: SignInMethod;
  email: string;
  name: string;
  plan: Plan;
  /** When the free week ends, if they started one (ms). Real billing replaces this. */
  trialEnds: number | null;
  since: number;
}

/** Stands in for Google or an emailed link: an account is made on this computer. */
export function signInStandIn(method: SignInMethod, now: number): Account {
  return { method, email: method === 'google' ? 'you@gmail.com' : 'you@example.com', name: 'Your name', plan: 'free', trialEnds: null, since: now };
}

/** Stands in for starting the 7-day free week: they are on Pro, and the week's end is noted. */
export const startTrial = (a: Account, now: number): Account => ({ ...a, plan: 'pro', trialEnds: now + TRIAL_DAYS * DAY_MS });

/** Back to the free plan. */
export const endPlan = (a: Account): Account => ({ ...a, plan: 'free', trialEnds: null });

export const planOf = (a: Account | null | undefined): Plan => (a?.plan === 'pro' ? 'pro' : 'free');

/** Whole days left of the free week, or null if they are not in one. */
export function trialDaysLeft(a: Account | null, now: number): number | null {
  if (!a || a.plan !== 'pro' || a.trialEnds === null) return null;
  // An hour of leeway, so a week that has just started doesn't read as eight days because the clock moved on a little.
  return Math.max(0, Math.ceil((a.trialEnds - now) / DAY_MS - 1 / 24));
}

/** The letter in the avatar circle. */
export const initialOf = (a: Account | null): string => (a?.name.trim()[0] ?? a?.email[0] ?? '?').toUpperCase();

/** "Google" or "email", for "signed in with Google". */
export const methodName = (a: Account): string => (a.method === 'google' ? 'Google' : 'email');

export const isAccount = (value: unknown): value is Account => {
  const a = value as Account | null;
  return !!a && typeof a === 'object' && (a.method === 'google' || a.method === 'email') && typeof a.email === 'string' && typeof a.name === 'string' && (a.plan === 'free' || a.plan === 'pro');
};

export async function loadAccount(): Promise<Account | null> {
  const stored = await browser.storage.local.get(ACCOUNT_KEY);
  return isAccount(stored[ACCOUNT_KEY]) ? stored[ACCOUNT_KEY] : null;
}

export const saveAccount = (account: Account | null): Promise<void> => (account ? browser.storage.local.set({ [ACCOUNT_KEY]: account }) : browser.storage.local.remove(ACCOUNT_KEY));

/** Calls back with the account now and each time it changes. Returns a function that stops listening. */
export function watchAccount(callback: (account: Account | null) => void): () => void {
  void loadAccount().then(callback);
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local' && changes[ACCOUNT_KEY]) callback(isAccount(changes[ACCOUNT_KEY].newValue) ? (changes[ACCOUNT_KEY].newValue as Account) : null);
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

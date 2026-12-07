// The preview build: the product with accounts and the paid plan switched on, against the stand-in that keeps the
// account on this computer. Walks sign-up, Settings, the free week, adding a language, signing out and starting
// over, and checks that none of the development tools are in this build.
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { newProgress, setOnboarding } from '../src/progress/progress';
import type { Progress } from '../src/progress/types';

declare const chrome: { storage: { local: { set(items: object): Promise<void>; get(key?: string | string[] | null): Promise<Record<string, any>>; clear(): Promise<void> } } };

const EXTENSION = resolve('build/chrome-mv3-preview');
let context: BrowserContext;
let worker: Worker;
let profile: string;
let extensionId: string;

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-accounts-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 700, height: 760 },
    reducedMotion: 'reduce',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  extensionId = new URL(worker.url()).host;
});

test.afterEach(async () => {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
});

const NOW = Date.now();
const url = (page: string) => `chrome-extension://${extensionId}/${page}`;
const stored = (...keys: string[]) => worker.evaluate((k) => chrome.storage.local.get(k), keys);

/** A learner who has finished setup (and is on level 11), optionally signed in. */
function setUp(signedIn: boolean, plan: 'free' | 'pro' = 'free') {
  const p: Progress = {
    ...setOnboarding(newProgress(NOW), { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: ['netflix', 'prime'], step: 7, done: true }, NOW),
    totalSecs: 7 * 3600 + 20 * 60,
    seen: { howItWorks: true },
  };
  const account = signedIn ? { method: 'google', email: 'you@gmail.com', name: 'Your name', plan, trialEnds: plan === 'pro' ? NOW + 7 * 86_400_000 : null, since: NOW } : null;
  return worker.evaluate(({ p, account }) => chrome.storage.local.set({ 'progress:fr': p, activeLanguage: 'fr', ...(account ? { account } : {}) }), { p, account });
}

async function popup(): Promise<Page> {
  const page = await context.newPage();
  await page.goto(url('popup.html'));
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  return page;
}

// Sign-up is no longer part of onboarding and nobody is asked to sign in (Phase 6 brings it back on the end card).
test.skip('onboarding ends with sign-up, and signing in finishes setup', async () => {
  const page = await context.newPage();
  // A first click on the icon: onboarding runs inside the popup.
  await page.goto(url('popup.html'));
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('card-hook')).toBeVisible();
  await page.getByTestId('hook-next').click();
  await page.getByTestId('language-next').click();
  await page.getByTestId('services-next').click();
  await page.getByTestId('level-next').click();
  // The daily goal leads straight to sign-up.
  await page.getByTestId('goal-next').click();

  // The sign-up card has no skip. It says "Save your plan" and flips to "Welcome back" for someone who has an account.
  const signup = page.getByTestId('card-signup');
  await expect(signup).toBeVisible();
  await expect(signup).toContainText('Save your');
  await expect(signup).toContainText('and start watching');
  await page.screenshot({ path: 'test-results/accounts/signup.png' });
  await page.getByTestId('signup-switch').click();
  await expect(signup).toContainText('Welcome');
  await expect(signup).toContainText('to your flower');
  await page.getByTestId('signup-switch').click();
  await expect(signup).toContainText('Save your');
  expect((await stored('progress:fr'))['progress:fr'].onboarding.done).toBe(false);

  await page.getByTestId('signup-google').click();
  // Signing in finishes setup, and the popup becomes the app.
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  const s = await stored('account', 'progress:fr');
  expect(s.account).toMatchObject({ method: 'google', plan: 'free', trialEnds: null });
  expect(s['progress:fr'].onboarding).toMatchObject({ done: true, step: 6 });
});

// Sign-up is no longer part of onboarding and nobody is asked to sign in (Phase 6 brings it back on the end card).
test.skip('the popup asks for sign-in until someone has signed in', async () => {
  await setUp(false);
  const page = await context.newPage();
  await page.goto(url('popup.html'));
  await expect(page.getByTestId('finish-setup')).toBeVisible();
  const rows = await page.locator('[data-testid^="finish-row-"]').evaluateAll((r) => r.map((x) => [x.textContent ?? '', x.getAttribute('data-done')]));
  expect(rows).toHaveLength(5);
  expect(rows.at(-1)![0]).toContain('Save your plan');
  expect(rows.at(-1)![1]).toBe('false');
  expect(rows.slice(0, -1).every(([, done]) => done === 'true')).toBe(true);
  // The button picks onboarding up again in the popup, at the sign-up card.
  await page.getByTestId('finish-button').click();
  await expect(page.getByTestId('card-signup')).toBeVisible();
});

test('settings: the account card, the plan, and the free week', async () => {
  await setUp(true);
  const page = await popup();
  await page.getByTestId('settings-button').click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await expect(page.getByTestId('settings-name')).toHaveText('Your name');
  await expect(page.getByTestId('settings-email')).toHaveText('you@gmail.com · signed in with Google');
  await expect(page.getByTestId('settings-plan')).toHaveText('Free plan');
  await expect(page.getByTestId('settings-pro')).toHaveText('Get Pro');
  await page.screenshot({ path: 'test-results/accounts/settings.png' });

  // Get Pro opens the Pro sheet, which lists what Pro adds and says the first week is free.
  await page.getByTestId('settings-pro').click();
  const sheet = page.getByTestId('pro-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('Several languages at once');
  await expect(sheet).toContainText('7 days free');
  await page.screenshot({ path: 'test-results/accounts/pro-sheet.png' });
  await page.getByTestId('pro-start').click();
  await expect(sheet).toHaveCount(0);
  await expect.poll(async () => (await stored('account')).account.plan).toBe('pro');
  await expect(page.getByTestId('settings-plan')).toHaveText('Pro plan');
  await expect(page.getByTestId('settings')).toContainText('Free week: 7 days left');

  await page.getByTestId('settings-pro').click();
  await expect(page.getByTestId('settings-plan')).toHaveText('Free plan');
  expect((await stored('account')).account.trialEnds).toBeNull();
});

test('settings: learning, captions, where you watch, help', async () => {
  await setUp(true);
  const page = await popup();
  await page.getByTestId('settings-button').click();

  // Daily goal.
  await expect(page.getByTestId('settings-goal-20')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('settings-goal-30').click();
  await expect(page.getByTestId('settings-goal-30')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await stored('progress:fr'))['progress:fr'].onboarding.goalMin).toBe(30);

  // How many words switch: fewer or more, between the three paces.
  const value = () => page.getByTestId('settings-mix-value').innerText();
  const start = parseInt(await value(), 10);
  await page.getByTestId('settings-mix-more').click();
  const more = parseInt(await value(), 10);
  expect(more).toBeGreaterThan(start);
  await expect.poll(async () => (await stored('pace')).pace).toBe(1.2);
  await expect(page.getByTestId('settings-mix-more')).toBeDisabled();
  await page.getByTestId('settings-mix-less').click();
  await page.getByTestId('settings-mix-less').click();
  expect(parseInt(await value(), 10)).toBeLessThan(start);
  await expect(page.getByTestId('settings-mix-less')).toBeDisabled();

  // The switches.
  for (const [id, key] of [['settings-auto', 'autoMix'], ['settings-pause', 'pauseOnHover'], ['settings-tint', 'tint']] as const) {
    await expect(page.getByTestId(id)).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId(id).click();
    await expect(page.getByTestId(id)).toHaveAttribute('aria-checked', 'false');
    await expect.poll(async () => (await stored('prefs')).prefs[key]).toBe(false);
  }

  // Where you watch: add Crave; the last one left can't be switched off; YouTube is a beta that can be switched on.
  await page.getByTestId('settings-service-crave').click();
  await expect.poll(async () => (await stored('progress:fr'))['progress:fr'].onboarding.services).toEqual(['netflix', 'prime', 'crave']);
  await expect(page.getByTestId('settings-service-youtube')).toBeEnabled();
  await page.getByTestId('settings-service-prime').click();
  await page.getByTestId('settings-service-crave').click();
  await expect.poll(async () => (await stored('progress:fr'))['progress:fr'].onboarding.services).toEqual(['netflix']);
  await expect(page.getByTestId('settings-service-netflix')).toBeDisabled();

  // Terms and privacy open the pages served by the API, each in its own tab.
  const opened: string[] = [];
  context.on('page', (p) => opened.push(p.url()));
  await page.getByTestId('settings-terms').click();
  await page.getByTestId('settings-privacy').click();
  await expect.poll(() => opened.length).toBe(2);
  expect(opened.some((u) => u.endsWith('/terms'))).toBe(true);
  expect(opened.some((u) => u.endsWith('/privacy'))).toBe(true);
  await expect(page.getByTestId('settings-version')).toHaveText('1.0.0');

  // Help: How it works.
  await page.getByTestId('settings-how').click();
  await expect(page.getByTestId('how-dialog')).toBeVisible();
  await expect(page.getByTestId('settings')).toHaveCount(0);
});

test('free plan: "Add a language" leads to Pro, and Pro can add any language that is ready', async () => {
  await setUp(true);
  const page = await popup();
  await page.getByTestId('language-chip').click();
  await expect(page.getByTestId('switcher-add')).toContainText('Add a language');
  await expect(page.getByTestId('switcher-add')).toContainText('Pro');
  await expect(page.getByTestId('language-switcher')).toContainText('The free plan learns one language at a time. Pro learns several at once.');
  await page.getByTestId('switcher-add').click();
  await expect(page.getByTestId('pro-sheet')).toBeVisible();
  await page.getByTestId('pro-start').click();

  // On Pro: pick from the whole list. Spanish is ready, the rest are greyed out and say Soon.
  await expect(page.getByTestId('add-language')).toContainText('Add a language');
  await expect(page.getByTestId('add-fr')).toContainText('Already learning');
  await expect(page.getByTestId('add-es')).toHaveAttribute('aria-pressed', 'true');
  for (const code of ['ja', 'it', 'ko', 'de', 'pt', 'hi']) await expect(page.getByTestId(`add-${code}`)).toContainText('Soon');
  await page.screenshot({ path: 'test-results/accounts/add-language.png' });
  await page.getByTestId('add-next').click();
  await expect(page.getByTestId('card-level')).toContainText('How much Spanish do you know?');
  await page.getByTestId('level-basic').click();
  await page.getByTestId('level-next').click();
  await expect(page.getByTestId('language-chip')).toContainText('Spanish');

  // Both languages are in the switcher now, with one streak between them and nothing to switch away from.
  await page.getByTestId('language-chip').click();
  await expect(page.getByTestId('language-switcher')).toContainText('One streak for all of them. Each keeps its own progress.');
  await expect(page.getByTestId('switcher-fr')).toBeVisible();
  await expect(page.getByTestId('switcher-es')).toContainText('Learning now');
  await expect(page.getByTestId('switcher-switch')).toHaveCount(0);
  const s = await stored('progress:fr', 'progress:es', 'account');
  expect(s['progress:es'].onboarding).toMatchObject({ language: 'es', levelId: 'basic', done: true });
  expect(s.account.plan).toBe('pro');
});

test('on the free plan "Switch to a different language" still works, through the same list', async () => {
  await setUp(true);
  const page = await popup();
  await page.getByTestId('language-chip').click();
  await page.getByTestId('switcher-switch').click();
  await expect(page.getByTestId('add-language')).toContainText('Switch language');
  await page.getByTestId('add-next').click();
  await expect(page.getByTestId('switch-dialog')).toContainText('The free plan learns one language at a time.');
  await expect(page.getByTestId('switch-pro')).toContainText('Keep both with');
  await page.getByTestId('switch-confirm').click();
  await expect(page.getByTestId('card-level')).toContainText('How much Spanish do you know?');
});

// Sign-up is no longer part of onboarding and nobody is asked to sign in (Phase 6 brings it back on the end card).
test.skip('signing out brings back sign-in, and deleting everything starts setup again', async () => {
  await setUp(true);
  const page = await popup();
  await page.getByTestId('settings-button').click();
  await page.getByTestId('settings-signout').click();
  await expect(page.getByTestId('finish-setup')).toBeVisible();
  expect((await stored('account')).account).toBeUndefined();
  // Progress is kept: signing out is not deleting.
  expect((await stored('progress:fr'))['progress:fr'].totalSecs).toBeGreaterThan(0);

  await setUp(true);
  await page.reload();
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  await page.getByTestId('settings-button').click();
  await page.getByTestId('settings-delete').click();
  await expect(page.getByTestId('delete-confirm')).toContainText("This can't be undone.");
  await page.getByTestId('delete-no').click();
  await expect(page.getByTestId('delete-confirm')).toHaveCount(0);
  expect((await stored('progress:fr'))['progress:fr']).toBeDefined();

  await page.getByTestId('settings-delete').click();
  await page.getByTestId('delete-yes').click();
  // Setup starts again from the first card, in the same popup.
  await expect(page.getByTestId('card-hook')).toBeVisible();
  const left = await worker.evaluate(() => chrome.storage.local.get(null));
  expect(left['progress:fr']).toBeUndefined();
  expect(left.account).toBeUndefined();
  expect(left.activeLanguage).toBeUndefined();
});

test('the preview build has none of the development tools', async () => {
  await setUp(true);
  const page = await context.newPage();
  // The developer panel, the gallery and the study pages are not in this build.
  await page.goto(url('popup.html?dev'));
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  await expect(page.getByTestId('demo-progress')).toHaveCount(0);
  for (const gone of ['gallery.html', 'options.html', 'welcome.html', 'check.html', 'onboarding.html']) {
    const failed = await page.goto(url(gone)).then(
      (r) => !r || !r.ok(),
      () => true,
    );
    expect(failed, gone).toBe(true);
  }
});

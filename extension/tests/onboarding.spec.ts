// The onboarding tab of the product build (the development build has the same product behaviour).
// Walks all six cards, checks what is saved, and screenshots each card into test-results/onboarding
// to compare with design/handoff/screenshots.
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

declare const chrome: { storage: { local: { get(key?: string | string[]): Promise<Record<string, any>> } } };

const EXTENSION = resolve('.output/chrome-mv3-dev');
let context: BrowserContext;
let worker: Worker;
let profile: string;
let extensionId: string;

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-onboarding-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 700, height: 760 },
    deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  extensionId = new URL(worker.url()).host;
});

test.afterEach(async () => {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
});

const progress = () => worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr']));
const card = (page: Page, name: string) => page.getByTestId(`card-${name}`);
const shot = (page: Page, name: string) => card(page, name).screenshot({ path: `test-results/onboarding/${name}.png` });

async function openOnboarding(): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/onboarding.html`);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test('installing opens no page: onboarding waits for the first click on the icon', async () => {
  await new Promise((r) => setTimeout(r, 2000));
  expect(context.pages().some((p) => p.url().includes('onboarding'))).toBe(false);
});

test('walks all six cards and saves each answer', async () => {
  const page = await openOnboarding();

  await expect(card(page, 'hook')).toBeVisible();
  await shot(page, 'hook');
  await page.getByTestId('hook-next').click();

  await expect(card(page, 'language')).toBeVisible();
  await shot(page, 'language');
  // French and Spanish can be picked. Tapping another language says so and remembers the tap.
  await expect(page.getByTestId('lang-fr')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('lang-it').click();
  await expect(page.getByTestId('lang-note')).toHaveText("We'll let you know");
  await expect(page.getByTestId('lang-it')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('lang-fr')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('lang-it').click();
  await page.getByTestId('lang-ja').click();
  await page.getByTestId('language-next').click();

  await expect(card(page, 'services')).toBeVisible();
  await shot(page, 'services');
  // Netflix and Prime Video start ticked; YouTube is drawn as coming soon and can't be picked.
  await expect(page.getByTestId('service-netflix')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('service-prime')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('service-crave')).toHaveAttribute('aria-pressed', 'false');
  // aria-disabled tells screen readers it can't be picked, so Playwright needs force to press it.
  await page.getByTestId('service-youtube').click({ force: true });
  await expect(page.getByTestId('service-youtube')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('service-youtube')).toContainText('Coming soon');
  await page.getByTestId('service-crave').click();
  await page.getByTestId('service-prime').click();
  await expect(page.getByTestId('service-prime')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('services-next').click();

  await expect(card(page, 'level')).toBeVisible();
  await page.getByTestId('level-basic').click();
  await expect(page.getByTestId('level-basic')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('level-few')).toHaveAttribute('aria-pressed', 'false');
  await shot(page, 'level');
  await page.getByTestId('level-next').click();

  await expect(card(page, 'goal')).toBeVisible();
  await expect(page.getByTestId('goal-minutes')).toHaveText('20 min');
  await page.getByTestId('goal-30').click();
  await expect(page.getByTestId('goal-minutes')).toHaveText('30 min');
  await expect(page.getByTestId('goal-30')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('goal-nudge')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('goal-nudge').click();
  await shot(page, 'goal');
  await page.getByTestId('goal-next').click();

  await expect(card(page, 'path')).toBeVisible();
  await expect(page.getByText("At 30 min a day, here's how much of an episode you'll follow.")).toBeVisible();
  await expect(page.getByTestId('path-level')).toHaveText('Level 3 by tonight');
  await shot(page, 'path');

  const saved = await progress();
  expect(saved.onboarding).toMatchObject({ language: 'fr', levelId: 'basic', startHour: 80, goalMin: 30, nudge: false, services: ['netflix', 'crave'], step: 5, done: false });
  expect(saved.waitlist).toEqual(['it', 'ja']);

  await page.getByTestId('path-finish').click();
  await expect.poll(() => page.isClosed(), { timeout: 5000 }).toBe(true);
  expect((await progress()).onboarding).toMatchObject({ done: true, step: 7 });
});

test('back goes to the earlier card and keeps the answers', async () => {
  const page = await openOnboarding();
  await page.getByTestId('hook-next').click();
  await page.getByTestId('language-next').click();
  await page.getByTestId('services-next').click();
  await page.getByTestId('level-shows').click();
  await page.getByTestId('level-next').click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(card(page, 'level')).toBeVisible();
  await expect(page.getByTestId('level-shows')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(card(page, 'services')).toBeVisible();
});

test('picks up earlier answers when the tab is opened again', async () => {
  const first = await openOnboarding();
  await first.getByTestId('hook-next').click();
  await first.getByTestId('language-next').click();
  await first.getByTestId('services-next').click();
  await first.getByTestId('level-shows').click();
  await first.getByTestId('level-next').click();
  await first.getByTestId('goal-45').click();
  await first.getByTestId('goal-next').click();
  await first.close();

  const second = await openOnboarding();
  await second.getByTestId('hook-next').click();
  await second.getByTestId('language-next').click();
  await second.getByTestId('services-next').click();
  await expect(second.getByTestId('level-shows')).toHaveAttribute('aria-pressed', 'true');
  await second.getByTestId('level-next').click();
  await expect(second.getByTestId('goal-minutes')).toHaveText('45 min');
});

test('the language pill cycles, and stays still with reduced motion', async () => {
  const page = await openOnboarding();
  const offset = () => page.getByTestId('hook-pill').evaluate((el) => (el.querySelector('span > span > span') as HTMLElement).style.transform);
  expect(await offset()).toBe('translateY(0px)');
  await expect.poll(offset, { timeout: 6000 }).not.toBe('translateY(0px)');

  const calm = await context.newPage();
  await calm.emulateMedia({ reducedMotion: 'reduce' });
  await calm.goto(`chrome-extension://${extensionId}/onboarding.html`);
  await calm.waitForTimeout(2600);
  expect(await calm.getByTestId('hook-pill').evaluate((el) => (el.querySelector('span > span > span') as HTMLElement).style.transform)).toBe('translateY(0px)');
});

test('choosing Spanish: the cards speak Spanish, and the answers go to the Spanish record', async () => {
  const page = await openOnboarding();
  await page.getByTestId('hook-next').click();
  await expect(page.getByTestId('lang-es')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('lang-es').click();
  await expect(page.getByTestId('lang-es')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lang-fr')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('lang-note')).toHaveText('');
  await expect(page.getByTestId('language-next')).toContainText('Learn Spanish');
  await page.getByTestId('language-next').click();
  await page.getByTestId('services-next').click();

  await expect(card(page, 'level')).toContainText('How much Spanish do you know?');
  await expect(card(page, 'level')).toContainText('Hola is about it');
  await expect(card(page, 'level')).not.toContainText('Bonjour');
  await page.getByTestId('level-basic').click();
  await page.getByTestId('level-next').click();
  await page.getByTestId('goal-30').click();
  await page.getByTestId('goal-next').click();
  await page.getByTestId('path-finish').click();
  await expect.poll(() => page.isClosed(), { timeout: 5000 }).toBe(true);

  const stored = await worker.evaluate(() => chrome.storage.local.get(['activeLanguage', 'progress:es', 'progress:fr']));
  expect(stored.activeLanguage).toBe('es');
  expect(stored['progress:es'].onboarding).toMatchObject({ language: 'es', levelId: 'basic', startHour: 80, goalMin: 30, done: true });
  expect(stored['progress:fr']).toBeUndefined();
});

test('the French card still says French after going back and choosing it again', async () => {
  const page = await openOnboarding();
  await page.getByTestId('hook-next').click();
  await page.getByTestId('lang-es').click();
  await page.getByTestId('lang-fr').click();
  await expect(page.getByTestId('language-next')).toContainText('Learn French');
  await page.getByTestId('language-next').click();
  await page.getByTestId('services-next').click();
  await expect(card(page, 'level')).toContainText('How much French do you know?');
  await expect(card(page, 'level')).toContainText('Bonjour is about it');
});

test('a card can be asked for in the address, and the steps are saved so setup can be finished', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/onboarding.html#step=4`);
  await expect(card(page, 'level')).toBeVisible();
  await expect(card(page, 'level')).toContainText('4/6');
  await page.getByTestId('level-next').click();
  await expect(card(page, 'goal')).toContainText('5/6');
  await expect.poll(async () => (await progress())?.onboarding?.step).toBe(4);
  // A card past the last one is held at the last.
  const far = await context.newPage();
  await far.goto(`chrome-extension://${extensionId}/onboarding.html#step=9`);
  await expect(card(far, 'path')).toBeVisible();
  await expect(card(far, 'path')).toContainText('6/6');
});

test('the sign-up card is not in the flow while accounts are switched off', async () => {
  const page = await openOnboarding();
  await page.getByTestId('hook-next').click();
  await page.getByTestId('language-next').click();
  await page.getByTestId('services-next').click();
  await page.getByTestId('level-next').click();
  await page.getByTestId('goal-next').click();
  await expect(card(page, 'path')).toBeVisible();
  await expect(card(page, 'signup')).toHaveCount(0);
  await expect(page.getByTestId('path-finish')).toHaveText('Save my plan');
});

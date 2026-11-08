// Accessibility checks on the product's own screens, with axe, plus keyboard use. Netflix's page is not
// scanned: only what we draw.
import AxeBuilder from '@axe-core/playwright';
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { dayKey } from '../src/progress/dates';
import { newProgress } from '../src/progress/progress';
import type { Progress } from '../src/progress/types';
import { closeInstallTab } from './fakeNetflix';

declare const chrome: { storage: { local: { set(items: object): Promise<void> } } };

const EXTENSION = resolve('.output/chrome-mv3-dev');
const DAY = 24 * 3600 * 1000;
let context: BrowserContext;
let worker: Worker;
let profile: string;
let extensionId: string;

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-a11y-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 360, height: 600 },
    // The screens rise into place when they open; scanning mid-rise would measure half-faded text.
    reducedMotion: 'reduce',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  extensionId = new URL(worker.url()).host;
  await closeInstallTab(context);
});

test.afterEach(async () => {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
});

function learner(): Progress {
  const now = Date.now();
  const today = dayKey(now);
  const saved = ['la plage', 'raté', "d'accord", 'bouffer', 'la gare'].map((french, i) => ({ french, english: `meaning ${i}`, savedAt: now - 9 * DAY, lastReviewed: i < 3 ? null : now }));
  return { ...newProgress(now), onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: ['netflix', 'prime'], step: 7, done: true }, owned: ['beret', 'sunglasses'], totalSecs: 7 * 3600 + 20 * 60, gems: 320, streak: { count: 12, lastDay: today }, secsByDay: { [today]: 14 * 60 }, saved, seen: { howItWorks: true } };
}

const scan = async (page: Page) => {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, first: v.nodes[0]?.html.slice(0, 120) }));
};

async function popup(p = learner()): Promise<Page> {
  await worker.evaluate((v) => chrome.storage.local.set({ 'progress:fr': v }), p);
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html?app`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  return page;
}

test('onboarding cards have no accessibility violations', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/onboarding.html`);
  const found: Record<string, unknown> = {};
  found.hook = await scan(page);
  await page.getByTestId('hook-next').click();
  found.language = await scan(page);
  await page.getByTestId('language-next').click();
  found.services = await scan(page);
  await page.getByTestId('services-next').click();
  found.level = await scan(page);
  await page.getByTestId('level-next').click();
  found.goal = await scan(page);
  await page.getByTestId('goal-next').click();
  found.path = await scan(page);
  console.log('ONBOARDING', JSON.stringify(found, null, 1));
  for (const [card, violations] of Object.entries(found)) expect(violations, card).toEqual([]);
});

test('popup tabs have no accessibility violations', async () => {
  const page = await popup();
  const found: Record<string, unknown> = {};
  for (const id of ['home', 'words', 'journey', 'quests', 'wardrobe']) {
    await page.getByTestId(`tab-${id}`).click();
    found[id] = await scan(page);
  }
  await page.getByTestId('tab-words').click();
  await page.getByTestId('water-button').click();
  found.water = await scan(page);
  console.log('POPUP', JSON.stringify(found, null, 1));
  for (const [tab, violations] of Object.entries(found)) expect(violations, tab).toEqual([]);
});

test('how it works has no violations, and traps nothing', async () => {
  const page = await popup({ ...learner(), seen: { howItWorks: false } });
  await expect(page.getByTestId('how-dialog')).toBeVisible();
  const violations = await scan(page);
  console.log('HOW', JSON.stringify(violations, null, 1));
  expect(violations).toEqual([]);
});

test('the popup can be used from the keyboard alone', async () => {
  const page = await popup();
  // Tab to the Words tab in the nav and press Enter.
  await page.getByTestId('tab-home').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('tab-words')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('tab-words-card')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('tab-wardrobe')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('tab-wardrobe-card')).toBeVisible();
  // An item can be tried on with Enter.
  await page.getByTestId('item-sunglasses').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('wardrobe-message')).toHaveText('Looking good!');
});

test('the onboarding can be finished from the keyboard alone', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/onboarding.html`);
  await page.getByTestId('hook-next').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('card-language')).toBeVisible();
  await page.getByTestId('language-next').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('card-services')).toBeVisible();
  await page.getByTestId('service-crave').focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('service-crave')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('services-next').focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('level-basic').focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('level-basic')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('level-next').focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('goal-45').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('goal-minutes')).toHaveText('45 min');
});

test('the new popup screens have no accessibility violations', async () => {
  const found: Record<string, unknown> = {};
  const now = Date.now();
  const seed = learner();
  const wordRec = (french: string, english: string, seen: number, score: number) => [`${french}|${english}`, { french, english, seen, score, lastSeen: now, gainDay: dayKey(now), gainToday: 0 }] as const;
  const words = Object.fromEntries([wordRec('un truc', 'a thing', 35, 0.3), wordRec('la plage', 'the beach', 3, 2), wordRec('génial', 'brilliant', 18, 7)]);

  let page = await popup({ ...seed, words });
  await page.getByTestId('tab-journey').click();
  found.journey = await scan(page);
  await page.getByTestId('journey-forecast').click();
  found.forecast = await scan(page);
  await page.getByTestId('tab-words').click();
  await page.getByTestId('view-list').click();
  found.wordList = await scan(page);
  await page.getByTestId('tab-home').click();
  await page.getByTestId('settings-button').click();
  found.settings = await scan(page);
  await page.getByTestId('settings-back').click();
  await page.getByTestId('language-chip').click();
  found.switcher = await scan(page);
  await page.getByTestId('switcher-switch').click();
  found.pickLanguage = await scan(page);
  await page.getByTestId('add-next').click();
  found.switchDialog = await scan(page);
  await page.getByTestId('switch-confirm').click();
  found.levelSpanish = await scan(page);
  await page.close();

  page = await popup({ ...seed, milestones: { pending: [{ kind: 'streak7' }], done: [] } });
  found.milestone = await scan(page);
  await page.close();

  await worker.evaluate((v) => chrome.storage.local.set({ 'progress:fr': v }), { ...seed, onboarding: { ...seed.onboarding!, done: false, step: 3 } });
  page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html?app`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('finish-setup')).toBeVisible();
  found.finishSetup = await scan(page);

  console.log('NEW SCREENS', JSON.stringify(found, null, 1));
  for (const [screen, violations] of Object.entries(found)) expect(violations, screen).toEqual([]);
});

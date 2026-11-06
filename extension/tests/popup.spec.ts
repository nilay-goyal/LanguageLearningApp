// The product popup, opened as popup.html?app in the development build. A learner close to the one in the
// design is seeded straight into storage, each tab is screenshotted into test-results/popup to compare with
// design/handoff/screenshots, and the interactions are checked.
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { dayKey } from '../src/progress/dates';
import { xpAtLevel } from '../src/progress/levels';
import { newProgress } from '../src/progress/progress';
import type { Progress } from '../src/progress/types';

declare const chrome: { storage: { local: { set(items: object): Promise<void>; get(key?: string | string[]): Promise<Record<string, any>> } } };

const EXTENSION = resolve('.output/chrome-mv3-dev');
const DAY = 24 * 3600 * 1000;
let context: BrowserContext;
let worker: Worker;
let profile: string;
let extensionId: string;

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-popup-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 360, height: 600 },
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

/** A learner near the design's: level 14, a 12 day streak, 14 of 20 minutes, 342 words, 320 gems. */
function seed(overrides: Partial<Progress> = {}): Progress {
  const now = Date.now();
  const today = dayKey(now);
  const p = newProgress(now - 40 * DAY);
  const saved = [
    ['la plage', 'the beach', 1], ['raté', 'missed', 6], ["d'accord", 'okay', 0], ['bouffer', 'to eat (slang)', 5], ['la gare', 'station', 1],
    ['tout de suite', 'right away', 0], ['le boulot', 'work, job', 2], ['génial', 'brilliant', 1], ['un truc', 'a thing', 7],
  ].map(([french, english, daysAgo]) => ({ french: french as string, english: english as string, savedAt: now - (Number(daysAgo) + 1) * DAY, lastReviewed: Number(daysAgo) > 3 ? now - Number(daysAgo) * DAY : now - 0.5 * DAY }));
  return {
    ...p,
    onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, done: true },
    xp: xpAtLevel(14) + 340,
    gems: 320,
    streak: { count: 12, lastDay: today },
    secsByDay: { [today]: 14 * 60 },
    totalSecs: 18 * 3600,
    knownByDay: { [dayKey(now - 9 * DAY)]: 324, [today]: 342 },
    understoodByDay: { [today]: { shown: 100, known: 41 }, [dayKey(now - 8 * DAY)]: { shown: 100, known: 35 } },
    saved,
    quests: {
      day: today,
      items: [
        { id: 'goal', target: 20, progress: 14, reward: 10, claimed: false },
        { id: 'save', target: 5, progress: 5, reward: 5, claimed: false },
        { id: 'check', target: 3, progress: 1, reward: 15, claimed: false },
      ],
    },
    challenge: { ...newProgress(now).challenge, secs: 9 * 3600 },
    seen: { howItWorks: true },
    ...overrides,
  };
}

const setProgress = (p: Progress) => worker.evaluate((v) => chrome.storage.local.set({ progress: v }), p);
const getProgress = () => worker.evaluate(() => chrome.storage.local.get('progress').then((s) => s.progress as Progress));

async function openPopup(p: Progress = seed()): Promise<Page> {
  await setProgress(p);
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html?app`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  return page;
}

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/popup/${name}.png` });
const tab = (page: Page, id: string) => page.getByTestId(`tab-${id}`).click();

test('every tab renders, and each is screenshotted', async () => {
  const page = await openPopup();
  await shot(page, 'home');
  await expect(page.getByTestId('streak')).toHaveText('12 day');
  await expect(page.getByTestId('minutes')).toHaveText('14/20');

  await tab(page, 'words');
  await expect(page.getByTestId('words-known')).toHaveText('342');
  await shot(page, 'words');

  await tab(page, 'journey');
  await expect(page.getByTestId('journey-level')).toContainText('Lvl 14');
  await expect(page.getByTestId('journey-level')).toContainText('Bud');
  await shot(page, 'journey');

  await tab(page, 'quests');
  await expect(page.getByTestId('quests-heading')).toContainText('2 quests left today');
  await shot(page, 'quests');

  await tab(page, 'wardrobe');
  await shot(page, 'wardrobe');
});

test('home: the power button pauses and resumes, and the flower opens the wardrobe', async () => {
  const page = await openPopup();
  const power = page.getByTestId('power');
  await expect(power).toHaveAttribute('aria-pressed', 'true');
  await power.click();
  await expect(power).toHaveText('Paused');
  expect((await worker.evaluate(() => chrome.storage.local.get('enabled'))).enabled).toBe(false);
  await power.click();
  await expect(power).toHaveText('On');
  await page.getByTestId('flower').click();
  await expect(page.getByTestId('tab-wardrobe-card')).toBeVisible();
});

test('home: a day with no streak says so honestly and the ring follows the minutes', async () => {
  const p = seed({ streak: { count: 0, lastDay: null }, secsByDay: {} });
  const page = await openPopup(p);
  await expect(page.getByText('Today starts a')).toBeVisible();
  await expect(page.getByTestId('minutes')).toHaveText('0/20');
  expect(await page.getByTestId('ring').getAttribute('stroke-dasharray')).toMatch(/^0 /);
});

test('how it works: shows once after onboarding, can be reopened with the ? button', async () => {
  const page = await openPopup(seed({ seen: { howItWorks: false } }));
  const dialog = page.getByTestId('how-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Three things, then you\'re set.');
  await shot(page, 'how-it-works');
  await expect(dialog).toBeFocused();
  await page.getByTestId('how-later').click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await getProgress()).seen.howItWorks).toBe(true);

  await page.reload();
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  await expect(dialog).toBeHidden();
  await page.getByTestId('how-button').click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('how it works does not appear before onboarding is finished', async () => {
  const page = await openPopup(seed({ seen: { howItWorks: false }, onboarding: null }));
  await expect(page.getByTestId('how-dialog')).toBeHidden();
});

test('words: tap a word to flip it, wilting ones are dashed, and watering three words works', async () => {
  const page = await openPopup();
  await tab(page, 'words');
  const words = page.getByTestId('word');
  await expect(words).toHaveCount(9);
  await expect(page.locator('[data-testid="word"][data-wilting="true"]')).toHaveCount(3);
  await expect(page.getByTestId('words-flower')).toHaveAttribute('data-wilting', 'true');
  await expect(page.getByTestId('water-button')).toContainText('Water 3 wilting words');

  await page.getByRole('button', { name: /^la plage/ }).click();
  await expect(page.getByRole('button', { name: /Means the beach/ })).toBeVisible();

  const before = await getProgress();
  await page.getByTestId('water-button').click();
  await expect(page.getByTestId('water-card')).toBeVisible();
  await shot(page, 'water');
  await expect(page.getByTestId('water-progress')).toHaveText('1 of 3');
  await expect(page.getByTestId('tab-home')).toHaveCount(0);

  await page.getByTestId('water-word').click();
  await expect(page.getByTestId('water-word')).toHaveAccessibleName(/^Means /);
  await page.getByTestId('water-got').click();
  await expect(page.getByTestId('water-progress')).toHaveText('2 of 3');
  await page.getByTestId('water-not').click();
  await expect(page.getByTestId('water-progress')).toHaveText('3 of 3');
  await page.getByTestId('water-got').click();

  await expect(page.getByTestId('tab-words-card')).toBeVisible();
  await expect.poll(async () => (await getProgress()).secsByDay[dayKey(Date.now())]).toBe(14 * 60 + 120);
  const after = await getProgress();
  expect(after.xp).toBeGreaterThan(before.xp);
  // Two were passed, one wasn't, so it comes back sooner but nothing is wilting right now.
  await expect(page.getByTestId('words-flower')).toHaveAttribute('data-wilting', 'false');
  await expect(page.getByTestId('water-button')).toContainText('All your words are watered');
  await expect(page.getByTestId('water-button')).toBeDisabled();
});

test('words: with nothing saved it says how to save a word', async () => {
  const page = await openPopup(seed({ saved: [] }));
  await tab(page, 'words');
  await expect(page.getByText('Hover a French word on Netflix and press Save.')).toBeVisible();
  await expect(page.getByTestId('water-button')).toBeDisabled();
});

test('quests: a finished quest can be claimed once, and the count and gems follow', async () => {
  const page = await openPopup();
  await expect(page.getByTestId('tab-quests')).toHaveAccessibleName('Quests, 2 quests to do');
  await tab(page, 'quests');
  const save = page.getByTestId('quest-save');
  await expect(save).toContainText('Claim +5');
  await save.click();
  await expect(save).toContainText('✓ +5');
  await expect.poll(async () => (await getProgress()).gems).toBe(325);
  await save.click();
  expect((await getProgress()).gems).toBe(325);
  await expect(page.getByTestId('quest-goal')).not.toContainText('Claim');
});

test('quests: the challenge shows this month’s prize and can be claimed when 15 hours are done', async () => {
  const page = await openPopup(seed({ challenge: { ...newProgress(Date.now()).challenge, secs: 15 * 3600 } }));
  await tab(page, 'quests');
  await expect(page.getByTestId('challenge-title')).toContainText('Watch 15 hours, win the scarf');
  await page.getByTestId('claim-challenge').click();
  await expect(page.getByTestId('challenge-progress')).toContainText('Won!');
  const p = await getProgress();
  expect(p.owned).toContain('scarf');
  expect(p.wearing.neck).toBe('scarf');
});

test('wardrobe: wear, take off, buy, and learn what is locked', async () => {
  const page = await openPopup();
  await tab(page, 'wardrobe');
  const message = page.getByTestId('wardrobe-message');
  await expect(message).toHaveText('Tap to try things on');

  await page.getByTestId('item-beret').click();
  await expect(message).toHaveText('Took off the beret');
  await expect.poll(async () => (await getProgress()).wearing.hat).toBeNull();
  await page.getByTestId('item-sunglasses').click();
  await expect(message).toHaveText('Looking good!');
  await expect(page.getByTestId('item-sunglasses')).toContainText('Wearing');

  await page.getByTestId('item-scarf').click();
  await expect(message).toHaveText('Scarf unlocks at 15 h (9/15 h)');
  await page.getByTestId('item-headphones').click();
  await expect(message).toHaveText('Headphones unlocks at Lvl 20');

  await page.getByTestId('item-crown').click();
  await expect(message).toHaveText('180 more gems. Finish a quest!');
  await page.getByTestId('item-partyHat').click();
  await expect(message).toContainText('New party hat!');
  await expect.poll(async () => (await getProgress()).gems).toBe(170);
  await expect(page.getByTestId('item-partyHat')).toContainText('Wearing');
});

test('journey: stages before the current one are done and later ones are locked', async () => {
  const page = await openPopup();
  await tab(page, 'journey');
  const state = (s: string) => page.getByTestId(`stage-${s}`).getAttribute('data-state');
  expect([await state('seed'), await state('sprout'), await state('bud'), await state('bloom'), await state('full')]).toEqual(['done', 'done', 'here', 'future', 'future']);
  await expect(page.getByTestId('total-words')).toContainText('342');
  await expect(page.getByTestId('total-understood')).toContainText('41%');
  await expect(page.getByTestId('total-watched')).toContainText('18 h');
  await expect(page.getByTestId('stage-bloom')).toContainText('Lvl 20 · headphones');
  await expect(page.locator('body')).not.toContainText('leagues');
});

test('journey: a new learner is a seed with nothing done', async () => {
  const page = await openPopup(newProgress(Date.now()));
  await tab(page, 'journey');
  await expect(page.getByTestId('journey-level')).toContainText('Lvl 1');
  await expect(page.getByTestId('stage-seed')).toHaveAttribute('data-state', 'here');
  await expect(page.getByTestId('stage-sprout')).toHaveAttribute('data-state', 'future');
  await expect(page.getByTestId('total-understood')).toContainText('–');
});

test('words: stickers never overlap each other or leave the popup, even with long phrases', async () => {
  const now = Date.now();
  const phrases = ["je ne sais pas", "qu'est-ce que c'est", 'peut-être', "tout à l'heure", "s'il vous plaît", 'en même temps', 'à bientôt', 'de rien', 'bon appétit'];
  const long = phrases.map((french, i) => ({ french, english: `meaning number ${i}`, savedAt: now - (i + 1) * DAY, lastReviewed: i < 3 ? now - 6 * DAY : now - 0.5 * DAY }));
  for (const saved of [seed().saved, long]) {
    const page = await openPopup(seed({ saved }));
    await tab(page, 'words');
    await expect(page.getByTestId('word')).toHaveCount(saved.length);
    const boxes = await page.getByTestId('word').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    // Rotation makes each box a little bigger than the sticker, so leave a small margin.
    const shrink = (b: { x: number; y: number; width: number; height: number }) => ({ l: b.x + 8, r: b.x + b.width - 8, t: b.y + 8, b: b.y + b.height - 8 });
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(360);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = shrink(boxes[i]!);
        const c = shrink(boxes[j]!);
        const overlap = a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b;
        expect(overlap, `stickers ${i} and ${j} overlap`).toBe(false);
      }
    }
    await shot(page, saved === long ? 'words-long' : 'words');
    await page.close();
  }
});

// The product popup, opened as popup.html?app in the development build. A learner close to the one in the
// design is seeded straight into storage, each tab is screenshotted into test-results/popup to compare with
// design/handoff/screenshots, and the interactions are checked.
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { dayKey } from '../src/progress/dates';
import { demoProgress } from '../src/progress/demo';
import { newProgress } from '../src/progress/progress';
import type { Progress } from '../src/progress/types';

declare const chrome: { storage: { local: { set(items: object): Promise<void>; get(key?: string | string[]): Promise<Record<string, any>> } } };

const EXTENSION = resolve('build/chrome-mv3-dev');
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

/** A learner near the design's: level 11, a 12 day streak, 14 of 20 minutes, 342 words, 320 gems. */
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
    onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: ['netflix', 'prime'], step: 7, done: true },
    owned: [...p.owned, 'sunglasses'],
    gems: 320,
    streak: { count: 12, lastDay: today },
    secsByDay: { [today]: 14 * 60 },
    totalSecs: 7 * 3600 + 20 * 60,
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

const setProgress = (p: Progress) => worker.evaluate((v) => chrome.storage.local.set({ 'progress:fr': v }), p);
const getProgress = () => worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr'] as Progress));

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
  await expect(page.getByTestId('streak')).toHaveText('12');
  await expect(page.getByTestId('minutes')).toHaveText('14 / 20 min');
  // The nav is three tabs at launch: Quests and Wardrobe are behind their feature flags.
  await expect(page.getByTestId('tab-quests')).toHaveCount(0);
  await expect(page.getByTestId('tab-wardrobe')).toHaveCount(0);

  await tab(page, 'words');
  await expect(page.getByTestId('words-known')).toHaveText('342');
  await shot(page, 'words');

  await tab(page, 'progress');
  await expect(page.getByTestId('progress-level')).toHaveText('Level 11');
  await expect(page.getByTestId('progress-hours')).toHaveText('7.3');
  await expect(page.getByTestId('progress-forecast')).toContainText('No subtitles in');
  await shot(page, 'progress');
});

test('home: the power button pauses and resumes', async () => {
  const page = await openPopup();
  const power = page.getByTestId('power');
  await expect(power).toHaveAttribute('aria-pressed', 'true');
  await power.click();
  await expect(power).toHaveText('Paused');
  expect((await worker.evaluate(() => chrome.storage.local.get('enabled'))).enabled).toBe(false);
  await power.click();
  await expect(power).toHaveText('On');
  // No flower, gems or wardrobe on Home.
  await expect(page.getByTestId('flower')).toHaveCount(0);
  await expect(page.getByTestId('gems')).toHaveCount(0);
});

test('home: the settings button is a round button', async () => {
  const page = await openPopup();
  const box = await page.getByTestId('settings-button').boundingBox();
  expect(Math.round(box!.width)).toBe(34);
  expect(Math.round(box!.height)).toBe(34);
});

test('home: the fading words row goes to Words, and the button opens the service', async () => {
  const page = await openPopup();
  await expect(page.getByTestId('fading-row')).toContainText('3');
  await expect(page.getByTestId('resume')).toContainText('Open Netflix');
  await page.getByTestId('fading-row').click();
  await expect(page.getByTestId('tab-words-card')).toBeVisible();
});

test('home: a day with no streak says so honestly and the bar follows the minutes', async () => {
  const p = seed({ streak: { count: 0, lastDay: null }, secsByDay: {} });
  const page = await openPopup(p);
  await expect(page.getByText('Start a streak today')).toBeVisible();
  await expect(page.getByTestId('minutes')).toHaveText('0 / 20 min');
  await expect(page.getByTestId('ring')).toHaveCSS('width', '0px');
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
  // "How it works" lives in Settings, under Help.
  await page.getByTestId('settings-button').click();
  await page.getByTestId('settings-how').click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('before onboarding is finished the popup offers to finish it, not Home or How it works', async () => {
  await setProgress(seed({ seen: { howItWorks: false }, onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: ['netflix', 'prime'], step: 4, done: false } }));
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html?app`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('finish-setup')).toBeVisible();
  await expect(page.getByTestId('tab-home-card')).toHaveCount(0);
  await expect(page.getByTestId('how-dialog')).toHaveCount(0);
  // Language, services and level are ticked; the goal and the path are not.
  const done = await page.locator('[data-testid^="finish-row-"]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-done')));
  expect(done).toEqual(['true', 'true', 'true', 'false']);
  await expect(page.getByTestId('finish-line')).toHaveText("You're part-way through setup. A few quick questions and you can start watching.");
  await shot(page, 'finish-setup');
  // The button picks onboarding up again, right here in the popup, at the daily goal card.
  await page.getByTestId('finish-button').click();
  await expect(page.getByTestId('card-goal')).toBeVisible();
  await expect(page.getByTestId('card-goal')).toContainText('5/5');
});

test('words: tap a word to flip it, fading ones are dashed, and reviewing three words works', async () => {
  const page = await openPopup();
  await tab(page, 'words');
  const words = page.getByTestId('word');
  await expect(words).toHaveCount(9);
  await expect(page.locator('[data-testid="word"][data-wilting="true"]')).toHaveCount(3);
  await expect(page.getByTestId('water-button')).toContainText('Review 3 fading words');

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
  // Two were passed, one wasn't, so it comes back sooner but nothing is wilting right now.
  await expect(page.getByTestId('water-button')).toContainText('No words need review');
  await expect(page.getByTestId('water-button')).toBeDisabled();
});

test('words: with nothing saved it says how to save a word', async () => {
  const page = await openPopup(seed({ saved: [] }));
  await tab(page, 'words');
  await expect(page.getByText('Hover a French word while you watch and press Save.')).toBeVisible();
  await expect(page.getByTestId('water-button')).toBeDisabled();
});

test.skip('quests: a finished quest can be claimed once, and the count and gems follow', async () => {
  const page = await openPopup();
  await expect(page.getByTestId('tab-quests')).toHaveAccessibleName(/^Quests ?2$/);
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

test.skip('quests: the challenge shows this month’s prize and can be claimed when 15 hours are done', async () => {
  const page = await openPopup(seed({ challenge: { ...newProgress(Date.now()).challenge, secs: 15 * 3600 } }));
  await tab(page, 'quests');
  await expect(page.getByTestId('challenge-title')).toContainText('Watch 15 hours, win the scarf');
  await page.getByTestId('claim-challenge').click();
  await expect(page.getByTestId('challenge-progress')).toContainText('Won!');
  const p = await getProgress();
  expect(p.owned).toContain('scarf');
  expect(p.wearing.neck).toBe('scarf');
});

test.skip('wardrobe: wear, take off, buy, and learn what is locked', async () => {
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
  await expect(message).toHaveText('Headphones unlocks at Lvl 40');

  await page.getByTestId('item-crown').click();
  await expect(message).toHaveText('180 more gems. Finish a quest!');
  await page.getByTestId('item-partyHat').click();
  await expect(message).toContainText('New party hat!');
  await expect.poll(async () => (await getProgress()).gems).toBe(170);
  await expect(page.getByTestId('item-partyHat')).toContainText('Wearing');
});

test.skip('journey: the map opens at the current level, with done levels starred and later ones locked', async () => {
  const page = await openPopup();
  await tab(page, 'journey');
  await expect(page.getByTestId('journey-level')).toHaveText('Level 11');
  await expect(page.getByTestId('journey-stage')).toHaveText('Sprout');
  await expect(page.getByTestId('journey-left')).toHaveText('40 min to 12');
  const kind = (l: number) => page.getByTestId(`level-${l}`).getAttribute('data-kind');
  expect([await kind(9), await kind(10), await kind(11), await kind(12), await kind(13)]).toEqual(['done', 'done', 'current', 'next', 'locked']);
  // It opens with the learner's level on screen, and the flower says how far to go.
  await expect(page.getByTestId('level-11')).toBeInViewport();
  await expect(page.getByTestId('journey-bubble')).toHaveText('40 min to go');
  await expect(page.getByTestId('journey-resume')).toContainText('40 min gets you to Level 12');
  // A level reached before stars were kept has the one star for reaching it.
  await expect(page.getByTestId('stars-10')).toHaveAttribute('data-stars', '1');
  await expect(page.getByTestId('chest-13')).toContainText('Sunglasses');
  await shot(page, 'journey');

  await page.getByTestId('level-12').click();
  await expect(page.getByTestId('journey-tip')).toHaveText('Level 12. 40 minutes away. One episode does it.');
  await page.getByTestId('level-10').click();
  await expect(page.getByTestId('journey-tip')).toContainText('Done.');
  await page.getByTestId('level-13').click();
  await expect(page.getByTestId('journey-tip')).toContainText('Locked.');
  await expect(page.locator('body')).not.toContainText('leagues');
});

test.skip('journey: a new learner is on level 1 with the map around them', async () => {
  // Set up but with nothing watched yet.
  const fresh = { ...newProgress(Date.now()), onboarding: { language: 'fr' as const, levelId: 'none', startHour: 0, goalMin: 20, nudge: true, services: ['netflix' as const], step: 7, done: true }, seen: { howItWorks: true } };
  const page = await openPopup(fresh);
  await tab(page, 'journey');
  await expect(page.getByTestId('journey-level')).toHaveText('Level 1');
  await expect(page.getByTestId('journey-stage')).toHaveText('Seed');
  await expect(page.getByTestId('level-1').getAttribute('data-kind')).resolves.toBe('current');
  await expect(page.getByTestId('journey-left')).toHaveText('15 min to 2');
  await expect(page.getByTestId('level-2')).toHaveAttribute('data-kind', 'next');
});

test.skip('journey: the progress bar opens the forecast, and a different pace changes only the forecast', async () => {
  const page = await openPopup();
  await tab(page, 'journey');
  await page.getByTestId('journey-forecast').click();
  await expect(page.getByTestId('forecast')).toBeVisible();
  await expect(page.getByTestId('pace-20')).toHaveAttribute('aria-pressed', 'true');
  const at20 = await page.getByTestId('forecast-when').innerText();
  await expect(page.getByTestId('forecast-line')).toContainText("At 20 min a day. That's around");
  await page.getByTestId('pace-10').click();
  const at10 = await page.getByTestId('forecast-when').innerText();
  expect(at10).not.toBe(at20);
  await expect(page.getByTestId('forecast-line')).toContainText('At 10 min a day');
  await shot(page, 'forecast');
  // Trying a pace does not change the goal.
  expect((await getProgress()).onboarding!.goalMin).toBe(20);
  await page.getByTestId('forecast-back').click();
  await expect(page.getByTestId('tab-journey-card')).toBeVisible();
});

test('words: the list shows every word met with its strength, weakest first, and a saved tab', async () => {
  const now = Date.now();
  const rec = (french: string, english: string, seen: number, score: number) => [`${french}|${english}`, { french, english, seen, score, lastSeen: now, gainDay: dayKey(now), gainToday: 0 }] as const;
  const words = Object.fromEntries([rec('un truc', 'a thing', 35, 0.3), rec('la plage', 'the beach', 3, 2), rec('génial', 'brilliant', 18, 7), rec('la rue', 'the street', 2, 4)]);
  const page = await openPopup(seed({ words, saved: seed().saved.filter((w) => ['la plage', 'un truc'].includes(w.french)) }));
  await tab(page, 'words');
  await page.getByTestId('view-list').click();
  await expect(page.getByTestId('list-tab-seen')).toContainText('All seen · 4');
  await expect(page.getByTestId('list-tab-saved')).toContainText('Saved · 2');
  const order = await page.getByTestId('list-row').evaluateAll((rows) => rows.map((r) => [r.querySelector('[lang]')!.textContent, r.getAttribute('data-strength')]));
  expect(order).toEqual([['un truc', '1'], ['la plage', '2'], ['la rue', '3'], ['génial', '4']]);
  await expect(page.getByTestId('list-row').first()).toContainText('a thing · seen 35×');
  await expect(page.getByTestId('list-row').first()).toContainText('Fading');
  // No show names are kept.
  await expect(page.getByTestId('word-list')).not.toContainText('last in');
  await shot(page, 'word-list');
  await page.getByTestId('list-tab-saved').click();
  await expect(page.getByTestId('list-row')).toHaveCount(2);
  await expect(page.getByTestId('list-hint')).toHaveText('2 words you starred while watching. Fading ones first.');
  // And back to the cloud.
  await page.getByTestId('view-cloud').click();
  await expect(page.getByTestId('word-board')).toBeVisible();
});

test('a milestone is shown once, the next time the popup opens, and the Share button copies one line', async () => {
  await setProgress(seed({ milestones: { pending: [{ kind: 'words100' }, { kind: 'level', level: 40, stage: 'bloom' }], done: ['words100'] } }));
  const page = await context.newPage();
  // The clipboard isn't available to a test page, so note what Share asks to copy.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => ((window as unknown as { copied: string }).copied = text) }, configurable: true });
  });
  await page.goto(`chrome-extension://${extensionId}/popup.html?app`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('milestone')).toBeVisible();
  await expect(page.getByTestId('milestone-big')).toHaveText('100 words');
  await expect(page.getByTestId('milestone-sub')).toHaveText('Every one came from a show you watched.');
  await expect(page.getByTestId('milestone-reward')).toHaveCount(0);
  await shot(page, 'milestone');
  await page.getByTestId('milestone-share').click();
  await expect(page.getByTestId('milestone-share')).toContainText('Copied');
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe('I saved 100 French words from shows I watched.');
  // Closing shows the next one, then Home. Moving up a stage is an ordinary level up, with no flower.
  await page.getByTestId('milestone-continue').click();
  await expect(page.getByTestId('milestone-big')).toHaveText('Level 40');
  await expect(page.getByTestId('milestone-sub')).toHaveText('Scenes get a little harder from here.');
  await page.getByTestId('milestone-close').click();
  await expect(page.getByTestId('milestone')).toHaveCount(0);
  await expect.poll(async () => (await getProgress()).milestones.pending).toEqual([]);
  await page.reload();
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  await expect(page.getByTestId('milestone')).toHaveCount(0);
});

test('languages: the chip opens the switcher, and switching to a new language sets its level first', async () => {
  const page = await openPopup();
  await page.getByTestId('language-chip').click();
  await expect(page.getByTestId('language-switcher')).toBeVisible();
  await expect(page.getByTestId('switcher-fr')).toContainText('Lvl 11 · 342 words');
  await expect(page.getByTestId('switcher-fr')).toContainText('Learning now');
  // The paid plan isn't on yet: no "Add a language" row and no Pro tag.
  await expect(page.getByTestId('switcher-add')).toHaveCount(0);
  await expect(page.getByTestId('language-switcher')).not.toContainText('Pro');
  await shot(page, 'language-switcher');

  await page.getByTestId('switcher-switch').click();
  // Every language is listed: French is the one being learned, Spanish can be picked, the rest are greyed out.
  await expect(page.getByTestId('add-language')).toContainText('Switch language');
  await expect(page.getByTestId('add-fr')).toContainText('Already learning');
  await expect(page.getByTestId('add-es')).toHaveAttribute('aria-pressed', 'true');
  for (const code of ['ja', 'it', 'ko', 'de', 'pt', 'hi']) {
    await expect(page.getByTestId(`add-${code}`)).toContainText('Soon');
    await expect(page.getByTestId(`add-${code}`)).toHaveAttribute('aria-disabled', 'true');
  }
  // A language that isn't ready can't be picked.
  await page.getByTestId('add-ja').click({ force: true });
  await expect(page.getByTestId('add-es')).toHaveAttribute('aria-pressed', 'true');
  await shot(page, 'pick-language');
  await page.getByTestId('add-next').click();
  await expect(page.getByTestId('switch-dialog')).toContainText('Switch to Spanish?');
  await expect(page.getByTestId('switch-dialog')).toContainText('Your French level and 342 words are saved, so you can switch back whenever you like.');
  await expect(page.getByTestId('switch-pro')).toHaveCount(0);
  await shot(page, 'switch-dialog');
  await page.getByTestId('switch-confirm').click();

  await expect(page.getByTestId('card-level')).toContainText('How much Spanish do you know?');
  await expect(page.getByTestId('card-level')).toContainText('I could order tapas');
  await expect(page.getByTestId('card-level')).toContainText('2/2');
  await page.getByTestId('level-basic').click();
  await expect(page.getByTestId('level-next')).toContainText('Start Spanish');
  await page.getByTestId('level-next').click();

  await expect(page.getByTestId('language-chip')).toContainText('Spanish');
  const stored = await worker.evaluate(() => chrome.storage.local.get(['activeLanguage', 'progress:es', 'progress:fr']));
  expect(stored.activeLanguage).toBe('es');
  // Goal and services carry over, the level is the new one, and it is not shown the intro again.
  expect(stored['progress:es'].onboarding).toMatchObject({ language: 'es', levelId: 'basic', startHour: 80, goalMin: 20, services: ['netflix', 'prime'], step: 6, done: true });
  expect(stored['progress:es'].seen.howItWorks).toBe(true);
  // French is kept as it was.
  expect(stored['progress:fr'].totalSecs).toBe(7 * 3600 + 20 * 60);

  // Back to French: it is already set up, so it comes straight back.
  await page.getByTestId('language-chip').click();
  await expect(page.getByTestId('switcher-es')).toContainText('Learning now');
  await expect(page.getByTestId('switcher-fr')).toContainText('Lvl 11');
  await page.getByTestId('switcher-fr').click();
  await expect(page.getByTestId('language-chip')).toContainText('French');
  expect((await worker.evaluate(() => chrome.storage.local.get('activeLanguage'))).activeLanguage).toBe('fr');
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

test('each language has its own progress, and the popup follows the language being learned', async () => {
  const french = seed();
  const spanish = demoProgress(Date.now(), 'es');
  spanish.streak = { count: 3, lastDay: dayKey(Date.now()) };
  await worker.evaluate(({ f, s }) => chrome.storage.local.set({ 'progress:fr': f, 'progress:es': s, activeLanguage: 'fr' }), { f: french, s: spanish });
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html?app`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('language-chip')).toContainText('French');
  await expect(page.getByTestId('streak')).toHaveText('12');

  // Switching the language changes everything the popup shows, live.
  await worker.evaluate(() => chrome.storage.local.set({ activeLanguage: 'es' }));
  await expect(page.getByTestId('language-chip')).toContainText('Spanish');
  await expect(page.getByTestId('streak')).toHaveText('3');
  await page.getByTestId('tab-progress').click();
  await expect(page.getByTestId('progress-level')).toBeVisible();
  await page.getByTestId('tab-words').click();
  await expect(page.getByRole('button', { name: /^la playa/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^la plage/ })).toHaveCount(0);

  // An action goes to the language being learned, and the other record is untouched.
  await page.getByTestId('tab-words').click();
  const savedBefore = (await worker.evaluate(() => chrome.storage.local.get('progress:fr')))['progress:fr'].saved.length;
  await page.evaluate(() => (globalThis as unknown as { chrome: { runtime: { sendMessage(m: unknown): Promise<unknown> } } }).chrome.runtime.sendMessage({ type: 'subtitle-learning:progress', action: { type: 'save', french: 'la gare', english: 'the station' } }));
  await expect.poll(async () => (await worker.evaluate(() => chrome.storage.local.get('progress:es')))['progress:es'].saved.some((w: { french: string }) => w.french === 'la gare')).toBe(true);
  expect((await worker.evaluate(() => chrome.storage.local.get('progress:fr')))['progress:fr'].saved.length).toBe(savedBefore);
});

test('the developer panel can change the language being learned, and demo data follows it', async () => {
  const dev = await context.newPage();
  await dev.goto(`chrome-extension://${extensionId}/popup.html?dev`);
  await dev.getByTestId('lang-es').click();
  await expect(dev.getByTestId('lang-es')).toHaveAttribute('aria-pressed', 'true');
  expect((await worker.evaluate(() => chrome.storage.local.get('activeLanguage'))).activeLanguage).toBe('es');
  await dev.getByTestId('demo-progress').click();
  await expect(dev.getByTestId('demo-note')).toContainText('Spanish');
  const stored = await worker.evaluate(() => chrome.storage.local.get(['progress:es', 'progress:fr']));
  expect(stored['progress:es'].onboarding.language).toBe('es');
  expect(stored['progress:es'].saved[0].french).toBe('la playa');
  expect(stored['progress:fr']).toBeUndefined();
});

test('the first click on the icon starts onboarding inside the popup, and finishing it opens the app', async () => {
  // A fresh install: nothing is stored, and the extension has opened no tab of its own.
  expect(context.pages().filter((p) => p.url().includes('onboarding'))).toHaveLength(0);
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('card-hook')).toBeVisible();
  await shot(page, 'first-click');
  await page.getByTestId('hook-next').click();
  await page.getByTestId('language-next').click();
  await page.getByTestId('services-next').click();
  await page.getByTestId('level-basic').click();
  await page.getByTestId('level-next').click();
  await page.getByTestId('goal-30').click();
  await page.getByTestId('goal-next').click();

  // Setup is done: the popup is now the app, and "How it works" shows once.
  await expect(page.getByTestId('tab-home-card')).toBeVisible();
  await expect(page.getByTestId('how-dialog')).toBeVisible();
  const saved = (await getProgress()).onboarding!;
  expect(saved).toMatchObject({ language: 'fr', levelId: 'basic', goalMin: 30, done: true, step: 6 });
});

test('closing the popup part-way keeps the answers, and clicking the icon again offers to finish', async () => {
  const first = await context.newPage();
  await first.goto(`chrome-extension://${extensionId}/popup.html`);
  await first.getByTestId('hook-next').click();
  await first.getByTestId('language-next').click();
  await first.getByTestId('services-next').click();
  await first.getByTestId('level-shows').click();
  await first.getByTestId('level-next').click();
  // The popup is closed here, as it is when someone clicks away.
  await first.close();

  const second = await context.newPage();
  await second.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(second.getByTestId('finish-setup')).toBeVisible();
  await second.getByTestId('finish-button').click();
  // It picks up at the daily goal card, with the earlier answer kept.
  await expect(second.getByTestId('card-goal')).toBeVisible();
  await second.getByRole('button', { name: 'Back' }).click();
  await expect(second.getByTestId('level-shows')).toHaveAttribute('aria-pressed', 'true');
});

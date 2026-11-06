// Screenshots the dev UI gallery into test-results/gallery, to compare with design/handoff/screenshots.
// Also checks that the fonts load from the extension and nothing is requested from a remote font service.
import { type BrowserContext, chromium, expect, test } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const EXTENSION = resolve('.output/chrome-mv3-dev');
let context: BrowserContext;
let profile: string;

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-gallery-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  });
});

test.afterEach(async () => {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
});

test('gallery renders, fonts are local, and cards are screenshotted', async () => {
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const id = new URL(worker.url()).host;
  const page = await context.newPage();
  const remote: string[] = [];
  page.on('request', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) remote.push(r.url());
  });
  await page.goto(`chrome-extension://${id}/gallery.html`);
  await page.evaluate(() => document.fonts.ready);

  const loaded = await page.evaluate(async () => {
    await Promise.all([document.fonts.load("700 20px 'Bricolage Grotesque'"), document.fonts.load("500 14px Inter")]);
    return { display: document.fonts.check("700 20px 'Bricolage Grotesque'"), body: document.fonts.check('500 14px Inter') };
  });
  expect(loaded).toEqual({ display: true, body: true });
  expect(remote).toEqual([]);

  for (const name of ['wardrobe', 'stages', 'shapes']) {
    const card = page.getByTestId(`card-${name}`);
    await expect(card).toBeVisible();
    await card.screenshot({ path: `test-results/gallery/${name}.png` });
  }
});

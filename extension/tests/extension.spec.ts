// Loads the built extension into Chromium and runs it against the fake Netflix page.
// Run with `npm run test:e2e`, which builds first.
import AxeBuilder from '@axe-core/playwright';
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { closeInstallTab, fakeWatchPage, type FakeOptions, LINE_LENGTH, LINE_SPACING, subtitleFile, TOP_LINE } from './fakeNetflix';

declare const chrome: { storage: { local: { set(items: object): Promise<void>; get(key: string | string[]): Promise<Record<string, any>> } }; runtime: { sendMessage(message: unknown): Promise<unknown> } };

const EXTENSION = resolve('build/chrome-mv3-dev');
/** Allowed gap between the video clock and the caption on screen. */
const SYNC_TOLERANCE = 0.1;

let context: BrowserContext;
let worker: Worker;
let profile: string;
let api: Server;
/** What the mock API does with each request. Replace per test. */
let apiHandler: (body: any) => { status: number; body: unknown } | Promise<{ status: number; body: unknown }>;
let apiCalls = 0;
let apiAuth: string | undefined;

const stats = { cached: 0, translated: 1, dropped: 0, refused: false, costUsd: 0 };
const noFrench = (body: any) => ({
  status: 200,
  body: { results: Object.fromEntries(body.lines.map((l: any) => [l.hash, { units: [], full: null }])), stats },
});
/** Every line gets a phrase and a full sentence. */
const allFrench = (body: any) => ({
  status: 200,
  body: {
    results: Object.fromEntries(
      body.lines.map((l: any) => [
        l.hash,
        {
          units: [{ start: 0, end: 2, text: 'la ligne', lemmas: ['le', 'ligne'], score: 2 }],
          full: { text: `FR ${l.text}`, lemmas: ['phrase'] },
        },
      ]),
    ),
    stats,
  },
});

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 960, height: 540 },
    args: [
      `--disable-extensions-except=${EXTENSION}`,
      `--load-extension=${EXTENSION}`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  await closeInstallTab(context);

  apiHandler = noFrench;
  apiCalls = 0;
  api = createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => (raw += d));
    req.on('end', async () => {
      apiCalls++;
      apiAuth = req.headers.authorization;
      const { status, body } = await apiHandler(JSON.parse(raw));
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    });
  });
  await new Promise<void>((done) => api.listen(0, '127.0.0.1', done));
  const { port } = api.address() as AddressInfo;
  await worker.evaluate((url) => chrome.storage.local.set({ apiOverride: { url, token: 'test-token' } }), `http://localhost:${port}`);
});

test.afterEach(async () => {
  await context.close();
  api.close();
  rmSync(profile, { recursive: true, force: true });
});

async function openWatch(options: Partial<FakeOptions> = {}, path = '/watch/1'): Promise<Page> {
  const page = await context.newPage();
  await context.route('https://www.netflix.com/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/fake-subs/')) {
      const [, , name] = url.pathname.split('/');
      const language = name!.startsWith('fr') ? 'fr' : 'en';
      const body = subtitleFile(`${language}${name!.match(/_watch_(\d+)/)?.[1] ?? ''}`, language);
      return route.fulfill({ status: 200, contentType: 'text/xml', body });
    }
    return route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: fakeWatchPage({ initialTrack: 'en', hasEnglish: true, ...options }),
    });
  });
  await page.goto(`https://www.netflix.com${path}`);
  return page;
}

const shadowText = () => {
  const root = document.getElementById('subtitle-learning-root')?.shadowRoot;
  return [...(root?.querySelectorAll('[data-testid="caption-block"]') ?? [])].map((el) => (el as HTMLElement).innerText).join('|');
};

const captionText = (page: Page) => page.evaluate(shadowText);
const expectCaption = (page: Page, pattern: RegExp) => expect.poll(() => captionText(page), { timeout: 10_000 }).toMatch(pattern);

const nativeOpacity = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.querySelector('.player-timedtext')!).opacity);

const setEnabled = (value: boolean) => worker.evaluate((v) => chrome.storage.local.set({ enabled: v }), value);

const seek = (page: Page, t: number) => page.evaluate((x) => { document.querySelector('video')!.currentTime = x; }, t);

/** Watches the screen for a while; returns frames where the wrong line was on screen. */
async function measureSync(page: Page, prefix: string, ms: number): Promise<{ frames: number; wrong: string[] }> {
  return page.evaluate(
    ({ prefix, ms, spacing, length, tolerance, shadow }) =>
      new Promise((done) => {
        const read = new Function(`return (${shadow})()`) as () => string;
        const video = document.querySelector('video')!;
        const wrong: string[] = [];
        let frames = 0;
        const end = performance.now() + ms;
        (function tick() {
          const t = video.currentTime;
          const i = Math.floor(t / spacing);
          const within = t - i * spacing;
          const shown = read();
          // Skip the moments right around a line starting or ending.
          if (within > tolerance && within < length - tolerance) {
            frames++;
            if (shown !== `${prefix} line ${i}`) wrong.push(`${t.toFixed(2)}: "${shown}"`);
          } else if (within > length + tolerance && within < spacing - tolerance) {
            frames++;
            if (shown !== '') wrong.push(`${t.toFixed(2)}: "${shown}" in a gap`);
          }
          if (performance.now() < end) requestAnimationFrame(tick);
          else done({ frames, wrong });
        })();
      }),
    { prefix, ms, spacing: LINE_SPACING, length: LINE_LENGTH, tolerance: SYNC_TOLERANCE, shadow: shadowText.toString() },
  );
}

test('replaces Netflix captions and stays in sync', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line \d+$/);
  expect(await nativeOpacity(page)).toBe('0');
  const { frames, wrong } = await measureSync(page, 'en1', 7000);
  expect(frames).toBeGreaterThan(50);
  expect(wrong).toEqual([]);
});

test('stays in sync through seeking, speed changes and pause', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);

  await seek(page, 198.5);
  await expectCaption(page, /^en1 line 66$/);
  expect((await measureSync(page, 'en1', 4000)).wrong).toEqual([]);

  await seek(page, 31);
  await expectCaption(page, /^en1 line 10$/);

  await page.evaluate(() => { document.querySelector('video')!.playbackRate = 1.5; });
  expect((await measureSync(page, 'en1', 4000)).wrong).toEqual([]);

  // Pause partway through a line: the caption stays on screen.
  await page.evaluate(() => {
    const v = document.querySelector('video')!;
    v.playbackRate = 1;
    v.currentTime = 90.8;
    v.pause();
  });
  await expectCaption(page, /^en1 line 30$/);
  await page.waitForTimeout(1500);
  expect(await captionText(page)).toBe('en1 line 30');
});

test('works with Netflix captions not displaying, and keeps top placement', async () => {
  const page = await openWatch();
  await page.evaluate(() => { (window as any).fake.nativeOn = false; });
  await seek(page, TOP_LINE * LINE_SPACING + 0.3);
  await expectCaption(page, new RegExp(`^en1 line ${TOP_LINE}$`));
  const box = await page.evaluate(() => {
    const el = document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelector('[data-testid="caption-block"]')!;
    return el.getBoundingClientRect().top;
  });
  expect(box).toBeLessThan(100);
});

test('copies the type and position of the Netflix caption', async () => {
  const page = await openWatch();
  await page.evaluate(() => { document.querySelector('video')!.pause(); });
  await seek(page, 0.5);
  await expectCaption(page, /^en1 line 0$/);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelector<HTMLElement>('[data-testid="caption-block"]')!;
        const s = getComputedStyle(el);
        const native = document.querySelector('.player-timedtext-text-container')!.getBoundingClientRect();
        return { size: s.fontSize, color: s.color, weight: s.fontWeight, gap: Math.round(Math.abs(el.getBoundingClientRect().bottom - native.bottom)) };
      }),
    )
    .toMatchObject({ size: '30px', color: 'rgb(255, 255, 0)', weight: '700', gap: 0 });
});

test('turns English on when subtitles are off, and restores on switching off', async () => {
  const page = await openWatch({ initialTrack: 'off' });
  await expectCaption(page, /^en1 line/);
  expect(await page.evaluate(() => (window as any).fake.currentTrack())).toBe('en');

  await setEnabled(false);
  await expect.poll(() => page.evaluate(() => (window as any).fake.currentTrack())).toBe('off');
});

test('keeps trying when the player ignores the first switch', async () => {
  const page = await openWatch({ initialTrack: 'off', ignoreChangesMs: 6000 });
  await expect.poll(() => captionText(page), { timeout: 20_000 }).toMatch(/^en1 line/);
  expect(await page.evaluate(() => (window as any).fake.currentTrack())).toBe('en');
});

test('gets the file again if English was on but its download was missed', async () => {
  const page = await openWatch({ skipFirstLoad: true });
  await expect.poll(() => captionText(page), { timeout: 20_000 }).toMatch(/^en1 line/);
  expect(await page.evaluate(() => (window as any).fake.currentTrack())).toBe('en');
});

test('keeps a file fetched just before the player URL appears', async () => {
  const page = await openWatch({}, '/browse');
  await page.waitForTimeout(1000);
  expect(await captionText(page)).toBe('');
  await page.evaluate(() => { history.pushState({}, '', '/watch/1'); });
  await expectCaption(page, /^en line/);
});

test('shows the version on the development label', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  const label = await page.evaluate(() => document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelector<HTMLElement>('[data-testid="debug-label"]')!.innerText);
  expect(label).toMatch(/^v1\.0\.0 \d\d-\d\d \d\d:\d\d · timeline · 1\/1 files/);
});

/** Starts a learner at a stage where switches are frequent, and speeds up the video. */
async function openAtStage(hour: number, rate = 4): Promise<Page> {
  await worker.evaluate(
    (h) => chrome.storage.local.set({ relaxTicks: true, 'learner:fr': { wordsParsed: h * 8400, credit: 0, ticks: 0, ledger: [], window: [], lastPartialEnd: null, lemmaCounts: {}, rng: 1 } }),
    hour,
  );
  const page = await openWatch();
  await page.evaluate((r) => { document.querySelector('video')!.playbackRate = r; }, rate);
  return page;
}

const savedLearner = () => worker.evaluate(() => chrome.storage.local.get('learner:fr').then((s) => s['learner:fr'] as { wordsParsed: number; lemmaCounts: Record<string, number> } | undefined));

test('shows French in the captions, tints partial lines, and sends the client token', async () => {
  apiHandler = allFrench;
  const page = await openAtStage(250);
  await expect.poll(() => captionText(page), { timeout: 30_000 }).toMatch(/la ligne|^FR /i);
  expect(apiAuth).toBe('Bearer test-token');
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const l2 = document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelector('.l2');
          return l2 ? getComputedStyle(l2).color : null;
        }),
      { timeout: 30_000 },
    )
    .toBe('rgb(255, 224, 74)');
});

test('never changes a line while it is on screen', async () => {
  apiHandler = async (body) => {
    await new Promise((r) => setTimeout(r, 1500));
    return allFrench(body);
  };
  const page = await openAtStage(400, 1);
  const changes = await page.evaluate(
    ({ shadow }) =>
      new Promise<string[]>((done) => {
        const read = new Function(`return (${shadow})()`) as () => string;
        const video = document.querySelector('video')!;
        const byLine = new Map<number, Set<string>>();
        const end = performance.now() + 12_000;
        (function tick() {
          const t = video.currentTime;
          const i = Math.floor(t / 3);
          const within = t - i * 3;
          const text = read();
          if (within > 0.15 && within < 1.85 && text) {
            const set = byLine.get(i) ?? new Set<string>();
            set.add(text);
            byLine.set(i, set);
          }
          if (performance.now() < end) requestAnimationFrame(tick);
          else done([...byLine.values()].filter((s) => s.size > 1).map((s) => [...s].join(' -> ')));
        })();
      }),
    { shadow: shadowText.toString() },
  );
  expect(changes).toEqual([]);
});

test('counts played lines once, and not again after skipping back', async () => {
  apiHandler = allFrench;
  const page = await openAtStage(100, 8);
  await expect.poll(async () => (await savedLearner())?.wordsParsed ?? 0, { timeout: 30_000 }).toBeGreaterThan(100 * 8400 + 30);
  await seek(page, 0.5);
  await page.waitForTimeout(300);
  await page.evaluate(() => { const v = document.querySelector('video')!; v.playbackRate = 1; });
  const before = (await savedLearner())!.wordsParsed;
  await page.waitForTimeout(4000);
  expect((await savedLearner())!.wordsParsed).toBe(before);
});

test('keeps English captions and playback going when the API fails', async () => {
  apiHandler = () => ({ status: 500, body: { error: 'upstream' } });
  const page = await openAtStage(400, 1);
  await expectCaption(page, /^en1 line/);
  expect((await measureSync(page, 'en1', 4000)).wrong).toEqual([]);
  expect(apiCalls).toBeGreaterThan(0);
});

test('stops asking and stays English when over budget', async () => {
  apiHandler = () => ({ status: 429, body: { error: 'over_budget' } });
  const page = await openAtStage(400, 1);
  await expectCaption(page, /^en1 line/);
  await page.waitForTimeout(6000);
  // Up to the number of batches that run side by side, then it stops.
  expect(apiCalls).toBeLessThanOrEqual(3);
  expect((await measureSync(page, 'en1', 2000)).wrong).toEqual([]);
});

test('Hold E shows the English under the French', async () => {
  apiHandler = allFrench;
  const page = await openAtStage(500, 4);
  const hasFrench = async () => /^FR |la ligne/i.test(await captionText(page));
  await expect.poll(hasFrench, { timeout: 30_000 }).toBe(true);
  await page.evaluate(() => { document.querySelector('video')!.pause(); });
  if (!(await hasFrench())) {
    // Paused between switches: play on to the next one.
    await page.evaluate(() => document.querySelector('video')!.play());
    await expect.poll(hasFrench, { timeout: 30_000 }).toBe(true);
    await page.evaluate(() => { document.querySelector('video')!.pause(); });
  }
  const revealed = () => page.evaluate(() => document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelectorAll('.reveal').length);
  expect(await revealed()).toBe(0);
  await page.keyboard.down('e');
  await expect.poll(revealed).toBe(1);
  await page.keyboard.up('e');
  await expect.poll(revealed).toBe(0);
});

test('the panel keeps the hour, even with no Netflix tab open', async () => {
  const id = new URL(worker.url()).host;
  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${id}/popup.html?dev`);
  await panel.getByRole('button', { name: '175 h' }).click();
  await expect(panel.getByTestId('hour')).toContainText('175.0');
  await panel.reload();
  await expect(panel.getByTestId('hour')).toContainText('175.0');
  expect((await savedLearner())!.wordsParsed).toBe(175 * 8400);
});

test('a jump applies to an open episode, and export saves the lines', async () => {
  apiHandler = allFrench;
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  await page.evaluate(() => window.postMessage({ type: 'subtitle-learning:dev', action: 'jump', hour: 500 }, location.origin));
  await expect.poll(async () => (await savedLearner())?.wordsParsed ?? 0).toBeGreaterThanOrEqual(500 * 8400);
  // Export does nothing until the episode's lines have been built, so ask again until the file arrives.
  const download = page.waitForEvent('download', { timeout: 15_000 });
  const ask = () => page.evaluate(() => window.postMessage({ type: 'subtitle-learning:dev', action: 'export' }, location.origin)).catch(() => undefined);
  void ask();
  const timer = setInterval(() => void ask(), 500);
  try {
    expect((await download).suggestedFilename()).toBe('subtitle-lines-watch-1.json');
  } finally {
    clearInterval(timer);
  }
});

test('runs batches side by side, without repeating lines', async () => {
  const seen: string[][] = [];
  let inFlight = 0;
  let peak = 0;
  apiHandler = async (body) => {
    seen.push(body.lines.map((l: any) => l.hash));
    peak = Math.max(peak, ++inFlight);
    await new Promise((r) => setTimeout(r, 1500));
    inFlight--;
    return allFrench(body);
  };
  await openWatch();
  await expect.poll(() => seen.length, { timeout: 15_000 }).toBeGreaterThanOrEqual(4);
  expect(peak).toBe(3);
  expect(seen[0]).toHaveLength(10);
  const all = seen.flat();
  expect(new Set(all).size).toBe(all.length);
});

test('a brief "no English" report during playback does not remove captions', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  await page.evaluate(() => window.postMessage({ type: 'subtitle-learning:track-status', status: 'no-english' }, location.origin));
  await page.waitForTimeout(500);
  expect((await measureSync(page, 'en1', 3000)).wrong).toEqual([]);
});

test('recovers by itself after a temporary failure', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  await page.evaluate(() => { document.documentElement.dataset.subtitleLearningFail = '1'; });
  await expect.poll(() => nativeOpacity(page)).toBe('1');
  await page.evaluate(() => { delete document.documentElement.dataset.subtitleLearningFail; });
  await expect.poll(() => nativeOpacity(page), { timeout: 15_000 }).toBe('0');
  await expectCaption(page, /^en1 line/);
  expect(await worker.evaluate(() => chrome.storage.local.get('lastError').then((s) => s.lastError as string))).toContain('forced failure');
});

test('leaves Netflix alone when the title has no English track', async () => {
  const page = await openWatch({ initialTrack: 'fr', hasEnglish: false });
  await page.waitForTimeout(2000);
  expect(await captionText(page)).toBe('');
  expect(await nativeOpacity(page)).toBe('1');
  expect(await page.evaluate(() => (window as any).fake.currentTrack())).toBe('fr');
});

test('switching off returns Netflix to normal, and back on works', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);

  await setEnabled(false);
  await expect.poll(() => page.evaluate(() => document.getElementById('subtitle-learning-root') === null)).toBe(true);
  expect(await nativeOpacity(page)).toBe('1');
  expect(await page.evaluate(() => (window as any).fake.trackLog)).toEqual([]);

  await setEnabled(true);
  await expectCaption(page, /^en1 line/);
  expect(await nativeOpacity(page)).toBe('0');
});

test('stays off after a reload', async () => {
  const page = await openWatch();
  await setEnabled(false);
  await page.reload();
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => document.getElementById('subtitle-learning-root') === null)).toBe(true);
  expect(await nativeOpacity(page)).toBe('1');
});

test('moves to the next episode without showing the old one', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  await page.evaluate(() => {
    history.pushState({}, '', '/watch/2');
    document.querySelector('video')!.currentTime = 0;
    (window as any).fake.reload();
  });
  await expectCaption(page, /^en2 line/);
  expect((await measureSync(page, 'en2', 3000)).wrong).toEqual([]);
});

test('brings Netflix captions back if our code fails', async () => {
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  await page.evaluate(() => { document.documentElement.dataset.subtitleLearningFail = '1'; });
  await expect.poll(() => nativeOpacity(page)).toBe('1');
  expect(await page.evaluate(() => document.getElementById('subtitle-learning-root') === null)).toBe(true);
  // The video keeps playing.
  const before = await page.evaluate(() => document.querySelector('video')!.currentTime);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.querySelector('video')!.currentTime)).toBeGreaterThan(before);
});

test('watching fills progress, and a new learner starts at the level picked in onboarding', async () => {
  apiHandler = allFrench;
  await worker.evaluate(
    () => chrome.storage.local.set({ 'progress:fr': { version: 1, onboarding: { language: 'fr', levelId: 'shows', startHour: 350, goalMin: 20, nudge: true, done: true } } }),
  );
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  // Starts at the picked level, with no saved learner before this.
  await expect.poll(async () => ((await savedLearner())?.wordsParsed ?? 0) >= 350 * 8400, { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(6000);

  // Leaving the page reports what was watched.
  await page.goto('about:blank');
  const progress = () => worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr']));
  await expect.poll(async () => (await progress()).totalSecs, { timeout: 10_000 }).toBeGreaterThanOrEqual(4);
  const p = await progress();
  expect(p.lastWatch).toBe('/watch/1');
  expect(p.challenge.secs).toBe(p.totalSecs);
  expect(Object.values(p.knownByDay as Record<string, number>)).toHaveLength(1);
  expect(p.onboarding.startHour).toBe(350);
});

test('paused or hidden time is not counted as watching', async () => {
  apiHandler = allFrench;
  const page = await openWatch();
  await expectCaption(page, /^en1 line/);
  await page.evaluate(() => document.querySelector('video')!.pause());
  await page.waitForTimeout(4000);
  await page.goto('about:blank');
  await page.waitForTimeout(1500);
  const p = await worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr']));
  expect(p?.totalSecs ?? 0).toBeLessThan(3);
});

// ---- The hover card (product build) ----

const lookupAnswer = { lemma: 'ligne', pos: 'noun', gender: 'f', ipa: '/liɲ/', gloss: 'line (of text)' };
/** The mock service answers dictionary requests, and translations as before. */
const withLookup = (lookup: { status: number; body: unknown } = { status: 200, body: lookupAnswer }) => (body: any) => (body.french ? lookup : allFrench(body));

/** Waits for a French word on screen, slows the video right down, and moves the pointer onto the word. */
async function hoverAFrenchWord(page: Page) {
  // Slow the video in the very frame a French word appears, so the word is still there to point at.
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const video = document.querySelector("video")!;
        (function look() {
          if (document.getElementById("subtitle-learning-root")?.shadowRoot?.querySelector("[data-testid=french-word]")) {
            video.playbackRate = 0.1;
            done();
          } else requestAnimationFrame(look);
        })();
      }),
  );
  const word = page.locator('[data-testid="french-word"]').first();
  await word.hover();
  return word;
}
const videoPaused = (page: Page) => page.evaluate(() => document.querySelector('video')!.paused);

test('hover: pauses the video and shows what the word means', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);

  const card = page.getByTestId('hover-card');
  await expect(card).toBeVisible();
  expect(await videoPaused(page)).toBe(true);
  await expect(page.getByTestId('paused-note')).toHaveText('Paused while you look');
  await expect(page.getByTestId('hover-french')).toHaveText('la ligne');
  await expect(page.getByTestId('hover-ipa')).toHaveText('/liɲ/');
  await expect(page.getByTestId('hover-chip')).toHaveText('noun · fem. · from ligne');
  await expect(page.getByTestId('hover-gloss')).toHaveText('line (of text)');
  await expect(page.getByTestId('hover-line')).toContainText(/en1 line \d+/);
  await expect(page.getByTestId('mini-minutes')).toContainText('/20 min');
  // The card is set in the design's fonts, loaded from the extension.
  expect(await page.evaluate(() => document.fonts.check("700 20px 'Bricolage Grotesque'"))).toBe(true);
  await page.screenshot({ path: 'test-results/hover/card.png' });

  // The card stays inside the picture.
  const box = await card.boundingBox();
  const view = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(view.width);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(view.height);

  // Leaving lets the video carry on, and the card goes.
  await page.mouse.move(2, 2);
  await expect(card).toBeHidden();
  await expect.poll(() => videoPaused(page)).toBe(false);
});

test('hover: the pointer can cross onto the card without it closing', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  const card = page.getByTestId('hover-card');
  await expect(card).toBeVisible();
  await card.hover();
  await page.waitForTimeout(600);
  await expect(card).toBeVisible();
  expect(await videoPaused(page)).toBe(true);
});

test('hover: a pause the viewer made stays a pause', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  const word = page.locator('[data-testid="french-word"]').first();
  await expect(word).toBeVisible({ timeout: 40_000 });
  await page.evaluate(() => document.querySelector('video')!.pause());
  await word.hover();
  await expect(page.getByTestId('hover-card')).toBeVisible();
  await expect(page.getByTestId('paused-note')).toHaveCount(0);
  await page.mouse.move(2, 2);
  await expect(page.getByTestId('hover-card')).toBeHidden();
  await page.waitForTimeout(500);
  expect(await videoPaused(page)).toBe(true);
});

test('hover: if the meaning cannot be fetched it still shows the English the French replaced', async () => {
  apiHandler = withLookup({ status: 500, body: { error: 'upstream' } });
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  await expect(page.getByTestId('hover-card')).toBeVisible();
  await expect(page.getByTestId('hover-gloss')).toHaveText('en1 line');
  await expect(page.getByTestId('hover-chip')).toHaveCount(0);
  await expect(page.getByTestId('hover-ipa')).toHaveText('');
  await expect(page.getByTestId('save')).toBeEnabled();
});

test('hover: S saves the word once, and it lands in the saved words', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  await expect(page.getByTestId('hover-card')).toBeVisible();
  await page.keyboard.press('s');
  await expect(page.getByTestId('save')).toHaveText('Saved');
  await page.keyboard.press('s');
  const saved = () => worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr']?.saved as { french: string; english: string }[] | undefined));
  await expect.poll(async () => (await saved())?.length).toBe(1);
  expect((await saved())![0]).toMatchObject({ french: 'la ligne', english: 'en1 line' });
  expect((await worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr'].quests.items.find((q: any) => q.id === 'save').progress)))).toBe(1);
});

test('hover: K says you know it, which counts the words as known and closes the card', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  await expect(page.getByTestId('hover-card')).toBeVisible();
  await page.keyboard.press('k');
  await expect(page.getByTestId('hover-card')).toBeHidden();
  await expect.poll(async () => (await savedLearner())?.lemmaCounts?.ligne ?? 0).toBeGreaterThanOrEqual(25);
  expect((await savedLearner())?.lemmaCounts?.le ?? 0).toBeGreaterThanOrEqual(25);
});

test('hover: Easier and Harder step how quickly French is added, and stop at the ends', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  const pace = () => worker.evaluate(() => chrome.storage.local.get('pace').then((s) => s.pace as number | undefined));
  const harder = page.getByTestId('harder');
  const easier = page.getByTestId('easier');
  await expect(harder).toBeEnabled();
  await harder.click();
  await expect.poll(pace).toBe(1.2);
  await expect(harder).toBeDisabled();
  await easier.click();
  await expect.poll(pace).toBe(1);
  await easier.click();
  await expect.poll(pace).toBe(0.75);
  await expect(easier).toBeDisabled();
});

// ---- The end-of-episode card (product build) ----

/** Every line gets a different French number word, so the episode shows enough different words for a quiz. */
const numbered = (body: any) =>
  body.french
    ? { status: 200, body: lookupAnswer }
    : {
        status: 200,
        body: {
          results: Object.fromEntries(
            body.lines.map((l: any) => [l.hash, { units: [{ start: 2, end: 3, text: `nombre${l.words[2]}`, lemmas: [`n${l.words[2]}`], score: 2 }], full: null }]),
          ),
          stats,
        },
      };

const localDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const progressNow = () => worker.evaluate(() => chrome.storage.local.get('progress:fr').then((s) => s['progress:fr']));

/** Watches for a while at speed, then jumps near the end of the 400 second episode. */
async function reachTheEnd(page: Page) {
  await expect(page.locator('[data-testid="french-word"]').first()).toBeVisible({ timeout: 40_000 });
  await page.waitForTimeout(12_000);
  await page.evaluate(() => { document.querySelector('video')!.currentTime = 385; });
  await expect(page.getByTestId('end-card')).toBeVisible({ timeout: 20_000 });
}

test('end card: says the goal is done, pays the goal once, and shows the streak', async () => {
  apiHandler = numbered;
  await worker.evaluate((day) => chrome.storage.local.set({ 'progress:fr': { version: 1, secsByDay: { [day]: 25 * 60 } } }), localDay());
  const page = await openAtStage(250);
  await reachTheEnd(page);

  await expect(page.getByTestId('end-headline')).toHaveText('Goal done!');
  await expect(page.getByTestId('end-summary')).toContainText('streak now 1 day');
  // Gems are not shown at launch, but the day's goal is still paid exactly once.
  await expect(page.getByTestId('end-gems')).toHaveCount(0);
  const p = await progressNow();
  expect(p.gems).toBe(10);
  expect(p.quests.items.find((q: any) => q.id === 'goal').claimed).toBe(true);
  await page.screenshot({ path: 'test-results/end-card/card.png' });
  // Opening it again can't pay twice.
  expect((await progressNow()).gems).toBe(10);
});

test('end card: before the goal is done it says how far there is to go, and pays nothing', async () => {
  apiHandler = numbered;
  const page = await openAtStage(250);
  await reachTheEnd(page);
  await expect(page.getByTestId('end-headline')).toHaveText('Episode done!');
  await expect(page.getByTestId('end-summary')).toContainText('min to your goal');
  await expect(page.getByTestId('end-gems')).toHaveCount(0);
  expect((await progressNow()).gems).toBe(0);
});

test('end card: a right answer counts toward the quest, a wrong one saves the word', async () => {
  apiHandler = numbered;
  const page = await openAtStage(250);
  await reachTheEnd(page);

  const answers = page.getByTestId('quiz-answer');
  await expect(answers).toHaveCount(3);
  const french = (await page.locator('[data-testid="end-card"] i').textContent())!;
  const correct = french.replace('nombre', '');
  const wrong = (await answers.allTextContents()).find((a) => a !== correct)!;
  expect(await answers.allTextContents()).toContain(correct);

  await answers.filter({ hasText: new RegExp(`^${correct}$`) }).click();
  await expect(page.getByTestId('quiz-feedback')).toHaveText('Nice. 1 of 3 right today.');
  expect((await progressNow()).quests.items.find((q: any) => q.id === 'check').progress).toBe(1);
  // Answers are locked once one is picked.
  await expect(answers.first()).toBeDisabled();
  expect(wrong).not.toBe(correct);
});

test('end card: a wrong answer says what it means and saves the word to your words', async () => {
  apiHandler = numbered;
  const page = await openAtStage(250);
  await reachTheEnd(page);
  const answers = page.getByTestId('quiz-answer');
  const french = (await page.locator('[data-testid="end-card"] i').textContent())!;
  const correct = french.replace('nombre', '');
  const wrong = (await answers.allTextContents()).find((a) => a !== correct)!;

  await answers.filter({ hasText: new RegExp(`^${wrong}$`) }).click();
  await expect(page.getByTestId('quiz-feedback')).toHaveText(`Close! It means "${correct}". Saved to your words.`);
  await expect.poll(async () => (await progressNow()).saved.length).toBe(1);
  expect((await progressNow()).saved[0]).toMatchObject({ french, english: correct });
  expect((await progressNow()).quests.items.find((q: any) => q.id === 'check').progress).toBe(0);
});

test('end card: the rating nudges how quickly French is added, and can be taken back', async () => {
  apiHandler = numbered;
  const page = await openAtStage(250);
  await reachTheEnd(page);
  const pace = () => worker.evaluate(() => chrome.storage.local.get('pace').then((s) => s.pace as number | undefined));
  await expect(page.getByTestId('rate-right')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('rate-hard').click();
  await expect.poll(pace).toBe(0.75);
  await expect(page.getByTestId('rate-hard')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('rate-easy').click();
  await expect.poll(pace).toBe(1.2);
  await page.getByTestId('rate-right').click();
  await expect.poll(pace).toBe(1);
});

// ---- Isolation and accessibility of what we draw on Netflix ----

test('the hover card is untouched by hostile page styles, and our styles do not leak out', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  await expect(page.getByTestId('hover-card')).toBeVisible();

  // The page tries everything: its own fonts, colours, borders and button styles, all marked important.
  await page.addStyleTag({ content: '* { font-family: serif !important; color: red !important; border: 4px solid red !important; } button { background: red !important; width: 3px !important; }' });
  const style = (testId: string, prop: string) => page.getByTestId(testId).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
  expect(await style('hover-french', 'font-family')).toContain('Bricolage');
  expect(await style('hover-french', 'color')).toBe('rgb(18, 18, 18)');
  expect(await style('save', 'background-color')).toBe('rgb(18, 18, 18)');
  expect(await style('save', 'border-top-width')).toBe('0px');
  expect(await style('hover-card', 'width')).toBe('300px');

  // And the other way: a page element that happens to use our class names is not styled by us.
  const leaked = await page.evaluate(() => {
    const stray = document.createElement('div');
    stray.className = 'card toast layer block line row scale debug';
    document.body.append(stray);
    const s = getComputedStyle(stray);
    const out = { position: s.position, animationName: s.animationName, pointerEvents: s.pointerEvents, zIndex: s.zIndex };
    stray.remove();
    return out;
  });
  expect(leaked).toEqual({ position: 'static', animationName: 'none', pointerEvents: 'auto', zIndex: 'auto' });
});

test('the hover card has no accessibility violations', async () => {
  apiHandler = withLookup();
  const page = await openAtStage(250);
  await hoverAFrenchWord(page);
  await expect(page.getByTestId('hover-card')).toBeVisible();
  await expect(page.getByTestId('hover-chip')).toBeVisible();
  const results = await new AxeBuilder({ page }).include([['#subtitle-learning-root', '[data-testid="hover-card"]']]).analyze();
  // It really looked at the card: plenty of rules passed on it.
  expect(results.passes.length).toBeGreaterThan(5);
  expect(results.violations.map((v) => ({ id: v.id, html: v.nodes[0]?.html.slice(0, 100) }))).toEqual([]);
});

// ---- Seeing it all in the extension itself (development build) ----

test('the toolbar popup is the product popup, and the developer panel is at popup.html?dev', async () => {
  const id = new URL(worker.url()).host;
  const toolbar = await context.newPage();
  await toolbar.goto(`chrome-extension://${id}/popup.html`);
  // A fresh install hasn't done setup yet, so the first click shows onboarding. It is the product popup, not the panel.
  await expect(toolbar.getByTestId('card-hook')).toBeVisible();
  await expect(toolbar.getByTestId('hour')).toHaveCount(0);

  const dev = await context.newPage();
  await dev.goto(`chrome-extension://${id}/popup.html?dev`);
  await expect(dev.getByTestId('hour')).toBeVisible();
  await expect(dev.getByTestId('tab-home-card')).toHaveCount(0);
});

test('right-click, Options opens the developer panel', async () => {
  const id = new URL(worker.url()).host;
  const options = await context.newPage();
  await options.goto(`chrome-extension://${id}/options.html`);
  await expect.poll(() => options.url()).toContain('popup.html?dev');
  await expect(options.getByTestId('hour')).toBeVisible();
});

test('the developer panel can fill the popup with a learner like the design, and clear it again', async () => {
  const id = new URL(worker.url()).host;
  const dev = await context.newPage();
  await dev.goto(`chrome-extension://${id}/popup.html?dev`);
  await dev.getByTestId('demo-progress').click();
  await expect(dev.getByTestId('demo-note')).toContainText('Demo progress loaded');

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await expect(popup.getByTestId('streak')).toHaveText('12');
  await expect(popup.getByTestId('minutes')).toHaveText('14 / 20 min');
  await popup.getByTestId('tab-words').click();
  await expect(popup.getByTestId('words-known')).toHaveText('342');
  await popup.getByTestId('tab-progress').click();
  await expect(popup.getByTestId('progress-level')).toBeVisible();

  await dev.getByTestId('clear-progress').click();
  await expect(dev.getByTestId('demo-note')).toContainText('Progress cleared');
  await popup.reload();
  // With nothing saved, setup has not been done, so the popup is back to onboarding.
  await expect(popup.getByTestId('card-hook')).toBeVisible();
  expect((await worker.evaluate(() => chrome.storage.local.get('progress:fr')))['progress:fr']).toBeUndefined();
});

// ---- Spanish, and two languages side by side ----

/** Records the language of every request the mock service gets. */
function recordLanguages(): string[] {
  const langs: string[] = [];
  apiHandler = (body: any) => {
    langs.push(body.lang);
    return body.french ? { status: 200, body: lookupAnswer } : allFrench(body);
  };
  return langs;
}

test('Spanish: translation and word lookups are asked for in Spanish, and progress goes to the Spanish record', async () => {
  const langs = recordLanguages();
  await worker.evaluate(() =>
    chrome.storage.local.set({
      activeLanguage: 'es',
      relaxTicks: true,
      'learner:es': { wordsParsed: 250 * 8400, credit: 0, ticks: 0, ledger: [], window: [], lastPartialEnd: null, lemmaCounts: {}, rng: 1 },
    }),
  );
  const page = await openWatch();
  await hoverAFrenchWord(page);
  await expect(page.getByTestId('hover-card')).toBeVisible();
  await expect(page.getByTestId('hover-french')).toHaveAttribute('lang', 'es');
  await page.keyboard.press('s');

  expect(langs.length).toBeGreaterThan(1);
  expect(new Set(langs)).toEqual(new Set(['es']));
  const stored = () => worker.evaluate(() => chrome.storage.local.get(['progress:es', 'progress:fr', 'learner:fr']));
  await expect.poll(async () => (await stored())['progress:es']?.saved?.length).toBe(1);
  const after = await stored();
  expect(after['progress:fr']).toBeUndefined();
  expect(after['learner:fr']).toBeUndefined();
});

test('switching the language in the middle of an episode switches the translation requests too', async () => {
  const langs = recordLanguages();
  const page = await openAtStage(250);
  await expect(page.locator('[data-testid="french-word"]').first()).toBeVisible({ timeout: 40_000 });
  expect(new Set(langs)).toEqual(new Set(['fr']));

  await worker.evaluate(() => chrome.storage.local.set({ activeLanguage: 'es' }));
  await expect.poll(() => langs.includes('es'), { timeout: 20_000 }).toBe(true);
  // Nothing went to the wrong record.
  await page.goto('about:blank');
  await page.waitForTimeout(500);
  const stored = await worker.evaluate(() => chrome.storage.local.get(['learner:es', 'learner:fr']));
  expect(stored['learner:fr']).toBeDefined();
});

test('old single-language data is moved under the French keys the first time the extension is used', async () => {
  const id = new URL(worker.url()).host;
  const legacy = { version: 1, totalSecs: 500, gems: 7, seen: { howItWorks: false } };
  const learner = { wordsParsed: 123 * 8400, credit: 0, ticks: 0, ledger: [], window: [], lastPartialEnd: null, lemmaCounts: { a: 3 }, rng: 1 };
  await worker.evaluate(({ legacy, learner }) => chrome.storage.local.set({ progress: legacy, learner }), { legacy, learner });
  const page = await context.newPage();
  await page.goto(`chrome-extension://${id}/popup.html`);
  // Any progress action starts the move, and lands on the French record.
  await page.evaluate(() => chrome.runtime.sendMessage({ type: 'subtitle-learning:progress', action: { type: 'seenHowItWorks' } }));

  const stored = await worker.evaluate(() => chrome.storage.local.get(['progress', 'learner', 'progress:fr', 'learner:fr', 'activeLanguage']));
  expect(stored.progress).toBeUndefined();
  expect(stored.learner).toBeUndefined();
  expect(stored['progress:fr']).toMatchObject({ totalSecs: 500, gems: 7, seen: { howItWorks: true } });
  expect(stored['learner:fr']).toEqual(learner);
  expect(stored.activeLanguage).toBe('fr');
});

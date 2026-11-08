// Runs the tester build (built with `--mode tester-test`) against the fake Netflix page and a
// mock service: setup, the recall check, reports, usage events and deleting data.
import { type BrowserContext, chromium, expect, type Page, test, type Worker } from '@playwright/test';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fakeWatchPage, subtitleFile } from './fakeNetflix';

declare const chrome: { storage: { local: { set(items: object): Promise<void>; get(key?: string | string[]): Promise<Record<string, any>> } } };

const EXTENSION = resolve('.output-test/chrome-mv3-tester-test');
const CODE = 'GOODCODE1';

interface Call {
  path: string;
  method: string;
  auth: string | undefined;
  body: any;
}

let context: BrowserContext;
let worker: Worker;
let profile: string;
let api: Server;
let calls: Call[];
let extensionId: string;

const stats = { cached: 0, translated: 1, dropped: 0, refused: false, costUsd: 0 };

function respond(call: Call): { status: number; body: unknown } {
  switch (call.path) {
    case '/v1/me':
      return call.auth === `Bearer ${CODE}` ? { status: 200, body: { ok: true, label: 'T01' } } : { status: 401, body: { error: 'bad_code' } };
    case '/v1/translate':
      return {
        status: 200,
        body: {
          results: Object.fromEntries(
            call.body.lines.map((l: any) => [
              l.hash,
              { units: [{ start: 0, end: 2, text: 'la ligne', lemmas: ['le', 'ligne'], score: 2 }], full: { text: `FR ${l.text}`, lemmas: ['phrase'] } },
            ]),
          ),
          stats,
        },
      };
    case '/v1/grade':
      return { status: 200, body: { grades: call.body.items.map(() => 'correct') } };
    default:
      return { status: 200, body: { ok: true, stored: call.body?.events?.length ?? 0 } };
  }
}

test.beforeEach(async () => {
  profile = mkdtempSync(join(tmpdir(), 'subtitle-learning-tester-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 960, height: 540 },
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`, '--autoplay-policy=no-user-gesture-required'],
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  extensionId = new URL(worker.url()).host;

  calls = [];
  api = createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => (raw += d));
    req.on('end', () => {
      const call: Call = { path: req.url ?? '', method: req.method ?? '', auth: req.headers.authorization, body: raw ? JSON.parse(raw) : null };
      calls.push(call);
      const { status, body } = respond(call);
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

const stored = (keys?: string | string[]) => worker.evaluate((k) => chrome.storage.local.get(k), keys);
const setStored = (items: object) => worker.evaluate((i) => chrome.storage.local.set(i), items);
const eventsSent = () => calls.filter((c) => c.path === '/v1/events').flatMap((c) => c.body.events.map((e: any) => e.event));

/** A tester who has finished the welcome page, at a stage where French is frequent. */
async function finishSetup(hour = 350): Promise<void> {
  await setStored({
    inviteCode: CODE,
    setup: { consentedAt: Date.now(), startHour: 0 },
    usage: { installedAt: Date.now(), secsSinceCheck: 0, totalSecs: 0, lastCheckAt: null, checksDone: 0, baseline0Done: true, baseline14Done: false, followUpDone: false },
    relaxTicks: true,
    'learner:fr': { wordsParsed: hour * 8400, credit: 0, ticks: 0, ledger: [], window: [], lastPartialEnd: null, lemmaCounts: {}, rng: 1 },
  });
}

async function openWatch(): Promise<Page> {
  const page = await context.newPage();
  await context.route('https://www.netflix.com/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/fake-subs/')) {
      const [, , name] = url.pathname.split('/');
      const language = name!.startsWith('fr') ? 'fr' : 'en';
      return route.fulfill({ status: 200, contentType: 'text/xml', body: subtitleFile(`${language}${name!.match(/_watch_(\d+)/)?.[1] ?? ''}`, language) });
    }
    return route.fulfill({ status: 200, contentType: 'text/html', body: fakeWatchPage({ initialTrack: 'en', hasEnglish: true }) });
  });
  await page.goto('https://www.netflix.com/watch/1');
  return page;
}

const shadowText = () => {
  const root = document.getElementById('subtitle-learning-root')?.shadowRoot;
  return [...(root?.querySelectorAll('[data-testid="caption-block"]') ?? [])].map((el) => (el as HTMLElement).innerText).join('|');
};
const captionText = (page: Page) => page.evaluate(shadowText);
const inShadow = (page: Page, testId: string) =>
  page.evaluate((id) => document.getElementById('subtitle-learning-root')?.shadowRoot?.querySelector(`[data-testid="${id}"]`)?.textContent ?? null, testId);

test('the tester build leaves Netflix alone until setup is finished', async () => {
  const page = await openWatch();
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => document.getElementById('subtitle-learning-root'))).toBeNull();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.player-timedtext')!).opacity)).not.toBe('0');

  // Finishing setup starts it without reloading the tab.
  await finishSetup();
  await expect.poll(() => captionText(page), { timeout: 10_000 }).toMatch(/line \d+/);
});

test('welcome page: consent, invite code, level, then the day-0 word check', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/welcome.html`);

  const next = page.getByTestId('consent-next');
  await expect(next).toBeDisabled();
  await page.getByTestId('adult').check();
  await expect(next).toBeDisabled();
  await page.getByTestId('agree').check();
  await next.click();

  // A wrong code is refused, the right one (typed with a dash and in lower case) is accepted.
  await page.getByTestId('code').fill('wrongcode');
  await page.getByTestId('code-next').click();
  await expect(page.getByTestId('code-error')).toBeVisible();
  await page.getByTestId('code').fill('good-code1');
  await page.getByTestId('code-next').click();

  await expect(page.getByTestId('level-next')).toBeDisabled();
  await page.getByTestId('level-30').click();
  await page.getByTestId('level-next').click();

  await page.waitForURL(/check\.html\?phase=baseline0/);
  const saved = await stored();
  expect(saved.inviteCode).toBe(CODE);
  expect(saved.setup.startHour).toBe(30);
  expect(saved.usage.installedAt).toBeGreaterThan(0);
  await expect.poll(() => eventsSent().some((e: any) => e.kind === 'consent' && e.version === '1')).toBe(true);

  // Twenty words: type an answer for the even ones and say "no idea" for the odd ones.
  await page.getByTestId('begin').click();
  for (let i = 0; i < 20; i++) {
    await expect(page.getByText(`${i + 1} of 20`)).toBeVisible();
    if (i % 2 === 0) {
      await page.getByTestId('answer').fill('a guess');
      await page.getByTestId('answer').press('Enter');
    } else {
      await page.getByTestId('noidea').click();
    }
  }
  await expect(page.getByTestId('score')).toHaveText('Thanks. That is recorded.');

  const recalls = eventsSent().filter((e: any) => e.kind === 'recall');
  expect(recalls).toHaveLength(20);
  expect(recalls.every((e: any) => e.phase === 'baseline0' && e.bucket === 'baseline')).toBe(true);
  expect(recalls.filter((e: any) => e.grade === 'correct')).toHaveLength(10);
  expect(recalls.filter((e: any) => e.grade === 'noidea')).toHaveLength(10);
  // Only the typed answers went to be graded.
  expect(calls.filter((c) => c.path === '/v1/grade').flatMap((c) => c.body.items)).toHaveLength(20);
  expect(JSON.stringify(recalls)).not.toMatch(/maison|guess/);
  expect((await stored('usage')).usage.baseline0Done).toBe(true);
});

test('watching: usage events, Hold E, a struggle signal, and R hides and reports the French', async () => {
  await finishSetup();
  const page = await openWatch();
  await page.evaluate(() => { document.querySelector('video')!.playbackRate = 4; });

  // The study build has no hover card: French is plain, not a target.
  await expect.poll(() => captionText(page), { timeout: 40_000 }).toMatch(/la ligne|FR en1/);
  expect(await page.locator('[data-testid="french-word"]').count()).toBe(0);

  // Pause the moment French reaches the screen: that is a struggle signal, and the French stays up.
  await page.evaluate(
    (shadow) =>
      new Promise<void>((done) => {
        const read = new Function(`return (${shadow})()`) as () => string;
        const video = document.querySelector('video')!;
        (function tick() {
          if (/la ligne|FR en1/.test(read())) {
            video.pause();
            done();
          } else requestAnimationFrame(tick);
        })();
      }),
    shadowText.toString(),
  );
  const before = await captionText(page);
  expect(before).toMatch(/la ligne|FR en1/);

  await page.keyboard.down('e');
  await page.waitForTimeout(300);
  await page.keyboard.up('e');

  await page.keyboard.press('r');
  await expect.poll(() => inShadow(page, 'toast')).toBe('Thanks, noted');
  await expect.poll(() => calls.some((c) => c.path === '/v1/report')).toBe(true);
  const report = calls.find((c) => c.path === '/v1/report')!.body;
  expect(report.english).toMatch(/^en1 line \d+$/);
  expect(report.french).toMatch(/la ligne|FR en1/);
  expect(report.lang).toBe('fr');
  // The reported French is gone, and the cue shows plain English.
  await expect.poll(() => captionText(page)).toMatch(/^en1 line \d+$/);
  expect((await stored('reportedUnits')).reportedUnits.length).toBeGreaterThan(0);
  await expect.poll(() => inShadow(page, 'toast'), { timeout: 5000 }).toBeNull();

  // Leaving the page sends what has been counted so far.
  await page.goto('about:blank');
  await expect.poll(() => eventsSent().map((e: any) => e.kind), { timeout: 10_000 }).toEqual(expect.arrayContaining(['tick', 'reveal', 'struggle']));
  const events = eventsSent();
  // A line counts once it has played, so the French line we paused on is not counted yet.
  const ticks = events.filter((e: any) => e.kind === 'tick');
  expect(ticks.reduce((sum: number, t: any) => sum + t.secs, 0)).toBeGreaterThanOrEqual(1);
  expect(ticks.reduce((sum: number, t: any) => sum + t.lines, 0)).toBeGreaterThan(0);
  expect(ticks[0]).toMatchObject({ pace: expect.any(String), build: '0.7.0' });
  expect(events.find((e: any) => e.kind === 'struggle')).toMatchObject({ type: 'pause' });
  const reveal = events.find((e: any) => e.kind === 'reveal');
  expect(reveal.ms).toBeGreaterThanOrEqual(200);
  expect([1, 2, 3, 4]).toContain(reveal.tier);
  // No subtitle text, title or video ID anywhere in the events.
  expect(JSON.stringify(events)).not.toMatch(/en1|line \d|la ligne|\/watch|"1"/);
});

test('the end-of-episode question is asked once and recorded', async () => {
  await finishSetup();
  const page = await openWatch();
  await page.evaluate(() => { document.querySelector('video')!.playbackRate = 4; });
  await expect.poll(() => captionText(page), { timeout: 30_000 }).toMatch(/la ligne|FR en1/);
  // The test build only needs a few seconds of watching. Then jump near the end (the video is 400 s).
  await page.waitForTimeout(6000);
  await page.evaluate(() => { document.querySelector('video')!.currentTime = 385; });

  await expect(async () => expect(await inShadow(page, 'feedback')).toContain('enjoy')).toPass({ timeout: 10_000 });
  await page.evaluate(() => (document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelector('[data-testid="enjoy-4"]') as HTMLElement).click());
  await expect(async () => expect(await inShadow(page, 'feedback')).toContain('follow')).toPass({ timeout: 5000 });
  await page.evaluate(() => (document.getElementById('subtitle-learning-root')!.shadowRoot!.querySelector('[data-testid="follow-mostly"]') as HTMLElement).click());

  await page.goto('about:blank');
  await expect.poll(() => eventsSent().map((e: any) => e.kind), { timeout: 10_000 }).toEqual(expect.arrayContaining(['rate', 'episode']));
  const events = eventsSent();
  expect(events.filter((e: any) => e.kind === 'rate')).toEqual([{ kind: 'rate', enjoy: 4, follow: 'mostly' }]);
  const episode = events.find((e: any) => e.kind === 'episode');
  expect(episode.length).toBe('short');
  expect(episode.firstFrenchSecs).toBeGreaterThanOrEqual(0);
});

test('popup: delete my data asks first, then clears everything', async () => {
  await finishSetup();
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.getByTestId('delete').click();
  expect(calls.some((c) => c.path === '/v1/me/delete')).toBe(false);
  await page.getByTestId('confirm-delete').click();
  await expect(page.getByTestId('note')).toContainText('deleted');
  expect(calls.filter((c) => c.path === '/v1/me/delete')).toHaveLength(1);
  const after = await stored(['inviteCode', 'setup', 'usage', 'exposure']);
  expect(after).toEqual({});
});

test('popup: shows a ready check and the finish-setup button', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByTestId('open-welcome')).toBeVisible();

  await finishSetup();
  const exposure = { shown: {} as Record<string, unknown>, pool: [], offered: 0 };
  for (let i = 0; i < 8; i++) exposure.shown[`mot${i}|word${i}`] = { french: `mot${i}`, english: `word${i}`, lemmas: [`mot${i}`], count: 5, first: 1, last: 1 };
  await setStored({
    exposure,
    usage: { installedAt: Date.now() - 5 * 86400000, secsSinceCheck: 4000, totalSecs: 4000, lastCheckAt: null, checksDone: 0, baseline0Done: true, baseline14Done: false, followUpDone: false },
  });
  await page.reload();
  await expect(page.getByTestId('check-ready')).toBeVisible();
});

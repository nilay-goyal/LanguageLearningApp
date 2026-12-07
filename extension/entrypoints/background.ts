// The background script: shows the on/off state and the "check ready" dot, and makes every
// request to our service. The page itself can't reach it, and the invite code stays here.
import type { Grade, LookupRequest, LookupResponse, MeResponse, OverBudgetResponse, ReportRequest, TelemetryEvent, TranslateRequest, TranslateResponse } from '../../shared/protocol';
import { API_URL, IS_TESTER } from '../src/config';
import type { TranslateOutcome } from '../src/learning/session';
import {
  ACTIVE_LANGUAGE_KEY,
  DEFAULT_LANGUAGE,
  isLanguage,
  type Language,
  LANGUAGES,
  learnerKey,
  LEGACY_LEARNER_KEY,
  LEGACY_PROGRESS_KEY,
  migrateLegacy,
  progressKey,
} from '../src/languages';
import { type Action, type ActionResult, isAction } from '../src/progress/actions';
import { applyShared, type Records } from '../src/progress/shared';
import { loadAccount, planOf } from '../src/account';
import { normalise } from '../src/progress/storage';
import {
  API_OVERRIDE_KEY,
  DELETE_MESSAGE,
  ENABLED_KEY,
  EVENT_QUEUE_KEY,
  EVENTS_MESSAGE,
  EXPOSURE_KEY,
  GRADE_MESSAGE,
  INVITE_KEY,
  isEnabledValue,
  LOOKUP_MESSAGE,
  PROGRESS_MESSAGE,
  REPORT_MESSAGE,
  REPORTED_KEY,
  SETUP_KEY,
  TRANSLATE_MESSAGE,
  USAGE_KEY,
  VERIFY_MESSAGE,
} from '../src/settings';
import { type ExposureStore, shownItemCount } from '../src/study/exposure';
import { addPlaySeconds, dueCheck, newUsage, type Usage } from '../src/study/usage';

const REQUEST_TIMEOUT_MS = 120_000;
const EVENT_CHUNK = 100;
const MAX_QUEUED_EVENTS = 3000;

type QueuedEvent = { at: number; event: TelemetryEvent };

/** Where to send requests, and with what token. Null when the extension isn't set up. */
async function apiConfig(): Promise<{ url: string; token: string } | null> {
  if (import.meta.env.MODE === 'development' || import.meta.env.MODE === 'tester-test') {
    const stored = await browser.storage.local.get(API_OVERRIDE_KEY);
    const override = stored[API_OVERRIDE_KEY] as { url: string; token: string } | undefined;
    if (override) return override;
  }
  if (import.meta.env.MODE === 'development') {
    const url = import.meta.env.WXT_API_URL as string | undefined;
    const token = import.meta.env.WXT_API_TOKEN as string | undefined;
    return url && token ? { url, token } : null;
  }
  const stored = await browser.storage.local.get(INVITE_KEY);
  const code = stored[INVITE_KEY] as string | undefined;
  if (code) return { url: API_URL, token: code };
  // The study build needs an invite code. The store version needs nothing: it calls the service with no token.
  return IS_TESTER ? null : { url: API_URL, token: '' };
}

interface ApiResult<T> {
  ok: boolean;
  status: number;
  body: T | null;
}

async function api<T>(path: string, method: 'GET' | 'POST', body?: unknown, tokenOverride?: string): Promise<ApiResult<T>> {
  const config = tokenOverride ? { url: (await apiConfig())?.url ?? API_URL, token: tokenOverride } : await apiConfig();
  if (!config) return { ok: false, status: 0, body: null };
  try {
    const response = await fetch(`${config.url}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(config.token ? { authorization: `Bearer ${config.token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return { ok: response.ok, status: response.status, body: (await response.json().catch(() => null)) as T | null };
  } catch {
    return { ok: false, status: 0, body: null };
  }
}

async function translate(request: TranslateRequest): Promise<TranslateOutcome> {
  const config = await apiConfig();
  if (!config) return { ok: false, reason: 'unconfigured' };
  const result = await api<TranslateResponse | OverBudgetResponse>('/v1/translate', 'POST', request);
  if (result.ok && result.body && 'results' in result.body) return { ok: true, response: result.body };
  if (result.status === 429 && result.body && 'error' in result.body && result.body.error === 'over_budget') return { ok: false, reason: 'over_budget' };
  return { ok: false, reason: 'failed' };
}

// ---- Usage, and the dot on the toolbar icon that says a check is ready ----

let storageQueue: Promise<unknown> = Promise.resolve();
/** Reads and writes to storage one at a time, so two updates can't overwrite each other. */
const serial = <T>(work: () => Promise<T>): Promise<T> => {
  const next = storageQueue.then(work, work);
  storageQueue = next.catch(() => undefined);
  return next;
};

async function readUsage(): Promise<Usage> {
  const stored = await browser.storage.local.get(USAGE_KEY);
  return (stored[USAGE_KEY] as Usage | undefined) ?? newUsage(Date.now());
}

async function showBadge(): Promise<void> {
  const stored = await browser.storage.local.get([ENABLED_KEY, USAGE_KEY, EXPOSURE_KEY, INVITE_KEY]);
  if (!isEnabledValue(stored[ENABLED_KEY])) {
    await browser.action.setBadgeBackgroundColor({ color: '#6b6b6b' });
    await browser.action.setBadgeText({ text: 'OFF' });
    return;
  }
  const usage = stored[USAGE_KEY] as Usage | undefined;
  const exposure = stored[EXPOSURE_KEY] as ExposureStore | undefined;
  const due = IS_TESTER && usage && stored[INVITE_KEY] ? dueCheck(usage, exposure ? shownItemCount(exposure) : 0, Date.now()) : null;
  await browser.action.setBadgeBackgroundColor({ color: '#2f6fed' });
  await browser.action.setBadgeText({ text: due ? '1' : '' });
}

// ---- Events ----

let flushing: Promise<void> | null = null;

async function flushEvents(): Promise<void> {
  if (flushing) return flushing;
  flushing = serial(async () => {
    // Usage events belong to the invite-only study. The store version collects and sends none.
    if (!IS_TESTER) return;
    const config = await apiConfig();
    if (!config) return;
    const stored = await browser.storage.local.get(EVENT_QUEUE_KEY);
    let queue = (stored[EVENT_QUEUE_KEY] as QueuedEvent[] | undefined) ?? [];
    while (queue.length > 0) {
      const chunk = queue.slice(0, EVENT_CHUNK);
      const result = await api('/v1/events', 'POST', { events: chunk });
      // A rejected batch (bad data) is dropped so it can't block the rest. A network or limit problem is retried later.
      if (!result.ok && result.status !== 400) break;
      queue = queue.slice(chunk.length);
    }
    await browser.storage.local.set({ [EVENT_QUEUE_KEY]: queue });
  }).finally(() => {
    flushing = null;
  });
  return flushing;
}

async function enqueueEvents(events: QueuedEvent[]): Promise<void> {
  await serial(async () => {
    const stored = await browser.storage.local.get([EVENT_QUEUE_KEY, USAGE_KEY]);
    const queue = [...((stored[EVENT_QUEUE_KEY] as QueuedEvent[] | undefined) ?? []), ...events].slice(-MAX_QUEUED_EVENTS);
    let usage = (stored[USAGE_KEY] as Usage | undefined) ?? newUsage(Date.now());
    for (const { event } of events) if (event.kind === 'tick') usage = addPlaySeconds(usage, event.secs);
    await browser.storage.local.set({ [EVENT_QUEUE_KEY]: queue, [USAGE_KEY]: usage });
  });
  await flushEvents();
}

// ---- Progress ----

/**
 * Moves data saved before there were two languages under the French keys. Must run inside the storage queue, or
 * be started through migrateStorage.
 */
async function migrateNow(): Promise<void> {
  const stored = await browser.storage.local.get([LEGACY_PROGRESS_KEY, LEGACY_LEARNER_KEY, progressKey('fr'), learnerKey('fr'), ACTIVE_LANGUAGE_KEY]);
  const { set, remove } = migrateLegacy(stored);
  if (Object.keys(set).length > 0) await browser.storage.local.set(set);
  if (remove.length > 0) await browser.storage.local.remove(remove);
}
const migrateStorage = () => serial(migrateNow);

/**
 * The only place a progress record is written: one action at a time, so updates can't overwrite each other.
 * The page names the language its action is about; if it doesn't, it is the active language.
 */
async function applyProgress(action: Action, requested?: unknown): Promise<ActionResult> {
  return serial(async () => {
    await migrateNow();
    const active = (await browser.storage.local.get(ACTIVE_LANGUAGE_KEY))[ACTIVE_LANGUAGE_KEY];
    const language: Language = isLanguage(requested) ? requested : isLanguage(active) ? active : DEFAULT_LANGUAGE;
    const stored = await browser.storage.local.get(LANGUAGES.map(progressKey));
    const now = Date.now();
    const records: Records = {};
    for (const lang of LANGUAGES) if (stored[progressKey(lang)] !== undefined) records[lang] = normalise(stored[progressKey(lang)], now);
    // The streak is shared by every language, so it is carried between their records.
    // The plan: Pro lifts the free limits. It comes from the account, which is kept on this computer for now.
    const plan = planOf(await loadAccount());
    // A tap on a "Soon" language or service is counted anonymously on the server, once per person and item.
    const wanted = action.type === 'interest' ? { kind: 'language', id: action.language, key: action.language } : action.type === 'interestService' ? { kind: 'service', id: action.id, key: `svc:${action.id}` } : null;
    const firstTap = !!wanted && !(records[language]?.waitlist ?? []).includes(wanted.key);
    const { writes, result } = applyShared(records, language, normalise(undefined, now), action, now, plan);
    await browser.storage.local.set(Object.fromEntries(Object.entries(writes).map(([lang, record]) => [progressKey(lang as Language), record])));
    if (wanted && firstTap) void api('/v1/interest', 'POST', { kind: wanted.kind, id: wanted.id });
    return result;
  });
}

async function deleteEverything(): Promise<boolean> {
  const result = await api('/v1/me/delete', 'POST', {});
  if (!result.ok) return false;
  await serial(() => browser.storage.local.remove([INVITE_KEY, SETUP_KEY, EVENT_QUEUE_KEY, USAGE_KEY, EXPOSURE_KEY, REPORTED_KEY, learnerKey('fr'), LEGACY_LEARNER_KEY]));
  return true;
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: { type?: string; [key: string]: unknown }, _sender, sendResponse) => {
    switch (message?.type) {
      case TRANSLATE_MESSAGE:
        void translate(message.request as TranslateRequest).then(sendResponse);
        return true;
      case PROGRESS_MESSAGE:
        // Only well-formed actions from our own pages are applied.
        if (!isAction(message.action)) {
          sendResponse({});
          return false;
        }
        void applyProgress(message.action, message.language).then(sendResponse);
        return true;
      case EVENTS_MESSAGE:
        void enqueueEvents(message.events as QueuedEvent[]).then(() => sendResponse({ ok: true }));
        return true;
      case REPORT_MESSAGE:
        void api('/v1/report', 'POST', message.report as ReportRequest).then((r) => sendResponse({ ok: r.ok }));
        return true;
      case LOOKUP_MESSAGE: {
        const request = message.request as Partial<LookupRequest> | undefined;
        const text = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
        if (!request || !isLanguage(request.lang) || !text(request.french, 120) || !text(request.english, 120) || (request.line !== undefined && !text(request.line, 500))) {
          sendResponse({ ok: false, result: null });
          return false;
        }
        void api<LookupResponse>('/v1/lookup', 'POST', request).then((r) => sendResponse({ ok: r.ok, result: r.ok ? r.body : null }));
        return true;
      }
      case GRADE_MESSAGE:
        void api<{ grades: Grade[] }>('/v1/grade', 'POST', { items: message.items }).then((r) => sendResponse({ ok: r.ok, grades: r.body?.grades ?? null }));
        return true;
      case VERIFY_MESSAGE:
        void api<MeResponse>('/v1/me', 'GET', undefined, String(message.code)).then((r) => sendResponse({ ok: r.ok && !!r.body?.ok, status: r.status }));
        return true;
      case DELETE_MESSAGE:
        void deleteEverything().then((ok) => sendResponse({ ok }));
        return true;
    }
    return undefined;
  });

  // First install of the tester build: open the welcome page. In development, reload stale tabs.
  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    // The study build opens its consent page; the product opens onboarding.
    // Only the study build opens a page on install (its consent page). The product's onboarding runs in the popup,
    // the first time the icon is clicked: Chrome doesn't let an extension open its popup by itself.
    if (reason === 'install' && IS_TESTER) await browser.tabs.create({ url: browser.runtime.getURL('/welcome.html') });
    if (import.meta.env.MODE === 'development' && reason === 'update') {
      const tabs = await browser.tabs.query({ url: 'https://www.netflix.com/*' });
      for (const tab of tabs) if (tab.id !== undefined) void browser.tabs.reload(tab.id);
    }
  });

  browser.runtime.onStartup.addListener(() => {
    void migrateStorage();
    void flushEvents();
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[ENABLED_KEY] || changes[USAGE_KEY] || changes[EXPOSURE_KEY] || changes[INVITE_KEY]) void showBadge();
  });

  void migrateStorage();
  void showBadge();
  void flushEvents();
});

// Runs the caption layer on Netflix: reads subtitle files and Netflix's own (hidden)
// captions, and draws ours. If anything here throws, the layer removes itself and
// Netflix's captions come back.
import { render } from 'preact';
import { type LookupResponse, lengthBucket, paceBucket, type ReportRequest, type TelemetryEvent } from '../../../shared/protocol';
import { IS_DEV, IS_TESTER } from '../config';
import { goalMinutes, minutesToday, streakNow, understoodDelta, understoodPct, wordKey } from '../progress/progress';
import type { Progress } from '../progress/types';
import {
  ACTIVE_LANGUAGE_KEY,
  DEFAULT_LANGUAGE,
  isLanguage,
  type Language,
  learnerKey,
  LEGACY_LEARNER_KEY,
  LEGACY_PROGRESS_KEY,
  pickVoice,
  progressKey,
} from '../languages';
import { loadActiveLanguage, loadProgress, sendAction, watchProgress } from '../progress/storage';
import { loadPageFonts } from '../ui/fonts';
import {
  COMMAND_MESSAGE,
  type CommandMessage,
  TRACK_STATUS_MESSAGE,
  type TrackStatusMessage,
  SUBTITLE_MESSAGE,
  type SubtitleMessage,
} from '../messages';
import { Caption, CAPTION_CSS, type CaptionProps, type CaptionStyle, DEFAULT_CAPTION_STYLE, unitKey } from '../overlay/Caption';
import type { FeedbackStage } from '../overlay/FeedbackCard';
import type { HoverProps } from '../overlay/HoverCard';
import type { EndCardProps, Rating } from '../overlay/EndCard';
import { buildQuiz, type Quiz } from '../learning/quiz';
import { buildBlocks, chooseSource, type Placement, syncSummary } from '../overlay/display';
import { buildLines } from '../learning/lines';
import { deserializeState, LearningSession, serializeState, type TranslateOutcome } from '../learning/session';
import {
  DEV_COMMAND_MESSAGE,
  EVENTS_MESSAGE,
  EXPORT_LINES_MESSAGE,
  EXPOSURE_KEY,
  INVITE_KEY,
  DEFAULT_PREFS,
  JUMP_KEY,
  type JumpRequest,
  LAST_ERROR_KEY,
  LOOKUP_MESSAGE,
  normalisePrefs,
  PACE_KEY,
  PACE_STEPS,
  PREFS_KEY,
  type Prefs,
  RELAX_TICKS_KEY,
  REPORT_MESSAGE,
  REPORTED_KEY,
  SETUP_KEY,
  STATUS_MESSAGE,
  type TabStatus,
  TRANSLATE_MESSAGE,
} from '../settings';
import type { ExposureStore } from '../study/exposure';
import { CueStore, isEpisodeLength } from '../subtitles/cueStore';
import { SERVICE_INFO } from '../platforms/services';
import type { PlatformAdapter } from '../platforms/types';
import { parseSubtitle } from '../subtitles/parse';
import type { Cue, Run, RunUnit } from '../subtitles/ttml';

/** How often slower things are re-measured: the video box and Netflix's caption. */
const MEASURE_MS = 250;
/** How long Netflix's caption is treated as stale after a seek or a start. */
const SETTLE_MS = 600;
const SYNC_SAMPLES = 200;
/** While no subtitle file has arrived, how often to retry and for how many times (5 minutes covers pre-roll ads). */
const RECOVER_EVERY_MS = 4000;
const MAX_RECOVERIES = 75;
/** After a failure, wait this long and try again, a limited number of times. */
const RESTART_AFTER_MS = 5000;
const MAX_RESTARTS = 5;
/** Hold this key to see the English line under the French. */
const REVEAL_KEY = 'e';
/** With the hover card open: save the word, or say you already know it. */
const TIPS_KEY = 'tips';
const SAVE_KEY = 's';
const KNOW_KEY = 'k';
/** After the pointer leaves a word or the card, the card waits this long, so the pointer can cross the gap. */
const HOVER_GRACE_MS = 250;
/** How quickly French is added: Easier and Harder step between these. */
const PACES = PACE_STEPS;
/** The hover card and caption colour are the product's. The study build keeps its plain tint and no hover. */
const PRODUCT = !IS_TESTER;
/** Press this key while French is on screen to report it as wrong. */
const REPORT_KEY = 'r';
/** Usage is sent in a batch this often. */
const TICK_EVERY_MS = 30_000;
/** A pause or rewind this soon after French appeared counts as a sign of struggling. */
const STRUGGLE_MS = 4000;
/** The end-of-episode question stays this long. */
const FEEDBACK_MS = 15_000;
const TOAST_MS = 2000;
/** The automated tests can't wait ten minutes, so the test build uses short thresholds. */
const FAST_TEST = import.meta.env.MODE === 'tester-test';
/** Only episodes watched for this long get the question, so a skipped trailer doesn't. */
const MIN_FEEDBACK_SECS = FAST_TEST ? 5 : 600;
/** An episode watched for less than this gets no summary event. */
const MIN_EPISODE_SECS = FAST_TEST ? 5 : 120;
const END_WINDOW_SECS = 25;
/** The product's end card needs this much watching first. The test builds and development use a few seconds. */
const MIN_END_CARD_SECS = FAST_TEST || IS_DEV ? 5 : 300;
/** The subtitle prompt waits for the video to have played this long with no subtitle file seen. */
const PROMPT_AFTER_SECS = FAST_TEST ? 3 : 8;
/** After "They're on", how long before the prompt looks again. */
const PROMPT_RECHECK_MS = FAST_TEST ? 2000 : 6000;
/** The end card goes away on its own after this long without being touched. */
const END_CARD_MS = 45_000;
/** How long the "Hold E" tip stays up before it counts as shown. */
const REVEAL_TIP_MS = 12_000;

const log = (...args: unknown[]) => {
  if (IS_DEV) console.debug('[subtitle-learning]', ...args);
};

export class CaptionController {
  private store = new CueStore();
  private running = false;
  private failed = false;
  private restarts = 0;
  /** The title has no English track, so Netflix is left entirely alone. */
  private passthrough = false;
  private episode: string;
  /** Whether the page was a watch page at the last check. */
  private onWatchPage: boolean;

  private frameId = 0;
  private measureTimer: ReturnType<typeof setInterval> | undefined;
  private nativeObserver: MutationObserver | null = null;
  private watchedNative: HTMLElement | null = null;
  private watchedVideo: HTMLVideoElement | null = null;

  private nativeText = '';
  private nativePlacement: Placement | null = null;
  private bottomOffset: number | null = null;
  private style: CaptionStyle = DEFAULT_CAPTION_STYLE;
  private box = { left: 0, top: 0, width: 0, height: 0 };
  private settleUntil = 0;
  private syncErrors: number[] = [];
  private lastKey = '';
  private trackStatus: TrackStatusMessage['status'] | null = null;
  private lastRecovery = 0;
  private recoveries = 0;
  private session: LearningSession | null = null;
  private lastLayout: string | null = null;
  private layoutBuild = 0;
  private revealing = false;
  /** The two first-time tips: each is shown once ever, then remembered. */
  private tips: { hover: boolean; reveal: boolean } = { hover: false, reveal: false };
  private revealTipSince: number | null = null;

  // ---- The hover card (product build) ----
  private hover: { unit: RunUnit; anchor: { x: number; top: number; bottom: number }; paused: boolean; saved: boolean } | null = null;
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;
  private lookups = new Map<string, LookupResponse | 'pending' | 'failed'>();
  private progress: Progress | null = null;
  /** The language being learned. Every action and request names it, so a switch can't write to the wrong record. */
  private language: Language = DEFAULT_LANGUAGE;

  // ---- The end card (product build) ----
  private endCard: {
    until: number;
    basePace: number;
    headline: string;
    minutes: number;
    streak: number | null;
    toGoal: number;
    gems: number;
    understood: { pct: number; delta: number | null } | null;
    quiz: Quiz | null;
    picked: string | null;
    feedback: string | null;
    rating: Rating;
  } | null = null;

  // ---- Tester study ----
  /** The tester build stays off until the welcome page is finished. */
  private needsSetup = IS_TESTER;
  private wanted = false;
  private outbox: { at: number; event: TelemetryEvent }[] = [];
  private playSecs = 0;
  private lastCountAt = 0;
  private lastTickAt = performance.now();
  private revealStart: { at: number; tier: 1 | 2 | 3 | 4; wps: number } | null = null;
  private frenchSeen: { at: number; tier: 1 | 2 | 3 | 4; wps: number; flagged: boolean } | null = null;
  private lastPlayTime = 0;
  private toast: string | null = null;
  private toastUntil = 0;
  private feedback: { stage: FeedbackStage; until: number; enjoy: 1 | 2 | 3 | 4 | 5 | null } | null = null;
  private feedbackDone = false;
  /** What the learner chose in Settings. */
  private prefs: Prefs = DEFAULT_PREFS;
  /** "Not now" or "They're on" was pressed: the subtitle prompt stays away until then (ms on the page clock), or for the episode. */
  private promptQuietUntil = 0;
  /** English subtitles have been seen on this service, so the prompt never comes back. */
  private englishSeen = false;
  private episodeId = '';
  private epPlaySecs = 0;
  private epStartedAt = performance.now();
  private epFirstFrench: number | null = null;
  private epRestarts = 0;
  private epRefetches = 0;
  private epSent = false;

  private hideStyle = document.createElement('style');
  private host = document.createElement('div');
  private mount = document.createElement('div');

  constructor(private adapter: PlatformAdapter) {
    this.episode = adapter.pageKey();
    this.onWatchPage = adapter.isWatchPage();
    this.hideStyle.textContent = `${adapter.native.root} { opacity: 0 !important; }`;
    this.host.id = 'subtitle-learning-root';
    const shadow = this.host.attachShadow({ mode: 'open' });
    const css = document.createElement('style');
    css.textContent = CAPTION_CSS;
    shadow.append(css, this.mount);
    // Files are collected even while off, so switching on mid-episode works at once.
    window.addEventListener('message', (event) => this.onMessage(event));
    window.addEventListener('keydown', (event) => this.onKey(event, true), true);
    window.addEventListener('keyup', (event) => this.onKey(event, false), true);
    window.addEventListener('pagehide', () => {
      this.session?.flush();
      this.finishEpisode();
      this.emitTick();
      this.sendEvents();
    });
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes[SETUP_KEY] || changes[INVITE_KEY]) void this.refreshSetup();
      if (changes[ACTIVE_LANGUAGE_KEY]) void this.switchLanguage(changes[ACTIVE_LANGUAGE_KEY].newValue);
      if (changes[PACE_KEY] && this.session) this.session.pace = Number(changes[PACE_KEY].newValue) || 1;
      if (changes[PREFS_KEY]) {
        this.prefs = normalisePrefs(changes[PREFS_KEY].newValue);
        if (this.session) this.session.autoMix = this.prefs.autoMix;
        this.lastKey = '';
      }
      if (changes[RELAX_TICKS_KEY] && this.session) this.session.relaxTicks = changes[RELAX_TICKS_KEY].newValue === true;
      const jump = changes[JUMP_KEY]?.newValue as JumpRequest | undefined;
      if (jump) this.session?.jump(jump.hour, jump.reset, this.watchedVideo?.currentTime ?? 0);
    });
    browser.runtime.onMessage.addListener((message: { type?: string }, _sender, sendResponse) => {
      if (message?.type === EXPORT_LINES_MESSAGE) {
        sendResponse(this.exportLines());
      } else if (message?.type === STATUS_MESSAGE) {
        const progress = this.session?.progress() ?? { lines: 0, translated: 0, stopped: null };
        sendResponse({ ...progress, running: this.running, needsSetup: this.needsSetup } satisfies TabStatus);
      }
    });
    if (PRODUCT) {
      // The mini bar shows the streak and today's minutes, and the card knows what is already saved.
      watchProgress((p) => {
        this.progress = p;
        this.lastKey = '';
      });
      void loadPageFonts((file) => browser.runtime.getURL(`/fonts/${file}` as '/popup.html'));
      // Asking early makes the browser load its voices, so the pronunciation button can appear.
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();
    }
    void this.loadLearner();
  }

  /** Sends an action for the language being learned. */
  private act(action: Parameters<typeof sendAction>[0]) {
    return sendAction(action, this.language);
  }

  private async loadLearner(): Promise<void> {
    const language = await loadActiveLanguage();
    this.language = language;
    const learner = learnerKey(language);
    const record = progressKey(language);
    const seenKey = `englishSeen:${this.adapter.id}`;
    const stored = await browser.storage.local.get([learner, LEGACY_LEARNER_KEY, record, LEGACY_PROGRESS_KEY, PACE_KEY, RELAX_TICKS_KEY, EXPOSURE_KEY, REPORTED_KEY, SETUP_KEY, seenKey, PREFS_KEY, TIPS_KEY]);
    this.englishSeen = stored[seenKey] === true;
    const savedTips = stored[TIPS_KEY] as { hover?: boolean; reveal?: boolean } | undefined;
    this.tips = { hover: savedTips?.hover === true, reveal: savedTips?.reveal === true };
    this.prefs = normalisePrefs(stored[PREFS_KEY]);
    // Data saved before there were two languages is French. The background moves it, but a page can start first.
    const savedLearner = stored[learner] ?? (language === 'fr' ? stored[LEGACY_LEARNER_KEY] : undefined);
    const savedProgress = stored[record] ?? (language === 'fr' ? stored[LEGACY_PROGRESS_KEY] : undefined);
    const session = new LearningSession(
      {
        translate: (request) =>
          browser.runtime.sendMessage({ type: TRANSLATE_MESSAGE, request }).catch((): TranslateOutcome => ({ ok: false, reason: 'failed' })),
        save: (state) => void browser.storage.local.set({ [learner]: serializeState(state) }),
        saveExposure: (store) => void browser.storage.local.set({ [EXPOSURE_KEY]: store }),
      },
      deserializeState(savedLearner),
      (stored[EXPOSURE_KEY] as ExposureStore | undefined) ?? undefined,
      (stored[REPORTED_KEY] as string[] | undefined) ?? [],
      language,
    );
    session.pace = Number(stored[PACE_KEY]) || 1;
    session.autoMix = this.prefs.autoMix;
    session.relaxTicks = stored[RELAX_TICKS_KEY] === true;
    // A tester starts at the level chosen on the welcome page, unless they have already begun.
    const setup = stored[SETUP_KEY] as { startHour?: number } | undefined;
    if (IS_TESTER && setup?.startHour && !savedLearner) session.jump(setup.startHour, true, 0);
    // The product starts at the level picked in onboarding, unless they have already begun.
    const picked = (savedProgress as { onboarding?: { startHour?: number } | null } | undefined)?.onboarding?.startHour;
    if (!IS_TESTER && picked && !savedLearner) session.jump(picked, true, 0);
    this.session = session;
    await this.refreshSetup();
  }

  /** The learner chose another language: save this one, and start the other's session on the same episode. */
  private async switchLanguage(next: unknown): Promise<void> {
    if (!isLanguage(next) || next === this.language) return;
    this.session?.flush();
    this.closeHover();
    this.endCard = null;
    this.lookups.clear();
    this.session = null;
    // Forces the new session to take this episode's lines again.
    this.lastLayout = null;
    await this.loadLearner();
  }

  /** The tester build runs only once the welcome page is finished and an invite code is saved. */
  private async refreshSetup(): Promise<void> {
    if (!IS_TESTER) return;
    const stored = await browser.storage.local.get([SETUP_KEY, INVITE_KEY]);
    this.needsSetup = !stored[SETUP_KEY] || !stored[INVITE_KEY];
    if (this.needsSetup) this.stop();
    else if (this.wanted) this.start();
  }

  // ---- Events, reports and the end-of-episode question ----

  private emit(event: TelemetryEvent): void {
    if (!IS_TESTER || this.needsSetup) return;
    this.outbox.push({ at: Date.now(), event });
    if (this.outbox.length >= 20) this.sendEvents();
  }

  private sendEvents(): void {
    if (this.outbox.length === 0 || !browser.runtime?.id) return;
    const events = this.outbox.splice(0);
    void browser.runtime.sendMessage({ type: EVENTS_MESSAGE, events }).catch(() => undefined);
  }

  /** Sends what played since the last call: seconds, and how much French at each tier. */
  /** Product build: tells the background how long French captions were watched, so progress, streak and quests move. */
  private sendProgress(): void {
    const session = this.session;
    if (!session || !browser.runtime?.id) return;
    this.lastTickAt = performance.now();
    // Whole seconds only. The remainder stays for next time, so no time is lost.
    const whole = Math.floor(this.playSecs);
    if (whole < 1) return;
    this.playSecs -= whole;
    const stats = session.drainStats();
    const path = this.adapter.resumePath() ?? undefined;
    void this.act({
      type: 'watch',
      secs: Math.min(whole, 3600),
      ...(path ? { path } : {}),
      shown: stats.tiers.reduce((a, b) => a + b, 0),
      known: stats.knownUnits,
      knownWords: session.knownWords(),
      words: session.drainWords(),
    });
  }

  private emitTick(): void {
    if (!IS_TESTER) return this.sendProgress();
    const session = this.session;
    const secs = Math.round(this.playSecs);
    this.playSecs = 0;
    this.lastTickAt = performance.now();
    if (!session) return;
    const stats = session.drainStats();
    if (secs <= 0 && stats.lines === 0) return;
    this.emit({
      kind: 'tick',
      secs: Math.min(secs, 3600),
      words: stats.words,
      l2Words: stats.l2Words,
      lines: stats.lines,
      linesFrench: stats.linesFrench,
      late: stats.late,
      tiers: stats.tiers,
      bySpeed: stats.bySpeed,
      hour: this.hourRounded(),
      pace: paceBucket(session.paceWpm),
      build: browser.runtime.getManifest().version,
    });
  }

  private hourRounded(): number {
    return Math.round((this.session?.hourNow ?? 0) * 100) / 100;
  }

  /** The French on screen now, with its tier and how fast the line is spoken. */
  private frenchNow(): { tier: 1 | 2 | 3 | 4; wps: number } | null {
    const video = this.watchedVideo;
    if (!video || !this.session) return null;
    for (const cue of this.store.activeAt(video.currentTime)) {
      const info = this.session.frenchInfo(cue);
      if (info) return info;
    }
    return null;
  }

  /** R, or the Report link on the hover card: reports the changed words on screen, hides them from now on, and says so for a moment. */
  private onReport(): void {
    const video = this.watchedVideo;
    const session = this.session;
    const videoId = this.adapter.episodeId();
    if (this.needsSetup || !video || !session || !videoId) return;
    const reports: ReportRequest[] = [];
    for (const cue of this.store.activeAt(video.currentTime)) reports.push(...session.report(cue, videoId));
    if (reports.length === 0) return;
    for (const report of reports) void browser.runtime.sendMessage({ type: REPORT_MESSAGE, report }).catch(() => undefined);
    void browser.storage.local.set({ [REPORTED_KEY]: session.reportedKeys() });
    this.toast = 'Thanks, noted';
    this.toastUntil = performance.now() + TOAST_MS;
    this.lastKey = '';
  }

  /** A pause or a step back just after French appeared. Counted once per piece of French. */
  private noteStruggle(type: 'pause' | 'rewind'): void {
    const seen = this.frenchSeen;
    if (!seen || seen.flagged || performance.now() - seen.at > STRUGGLE_MS || document.visibilityState !== 'visible') return;
    seen.flagged = true;
    this.emit({ kind: 'struggle', type, tier: seen.tier, hour: this.hourRounded(), wps: Math.min(100, Math.round(seen.wps * 100) / 100) });
  }

  /** One summary per episode, once it has been watched for a couple of minutes. */
  private finishEpisode(): void {
    const video = this.watchedVideo;
    if (!IS_TESTER || this.epSent || !this.session || this.epPlaySecs < MIN_EPISODE_SECS) return;
    this.epSent = true;
    this.emit({
      kind: 'episode',
      firstFrenchSecs: this.epFirstFrench === null ? null : Math.round(this.epFirstFrench),
      lines: this.session.episodeSummary().lines,
      lateLines: this.session.episodeSummary().late,
      restarts: this.epRestarts,
      refetches: this.epRefetches,
      minutes: Math.round(this.epPlaySecs / 6) / 10,
      length: lengthBucket(video && Number.isFinite(video.duration) ? video.duration : this.epPlaySecs),
      pace: paceBucket(this.session.paceWpm),
    });
  }

  private resetEpisode(videoId: string): void {
    this.finishEpisode();
    this.episodeId = videoId;
    this.epPlaySecs = 0;
    this.epStartedAt = performance.now();
    this.epFirstFrench = null;
    this.epRestarts = 0;
    this.epRefetches = 0;
    this.epSent = false;
    this.feedback = null;
    this.endCard = null;
    this.feedbackDone = false;
    this.frenchSeen = null;
    this.promptQuietUntil = 0;
  }

  /** Near the end of an episode watched for a while, asks the two questions once. */
  private maybeAskFeedback(video: HTMLVideoElement): void {
    if (this.feedbackDone || this.feedback || this.endCard || this.epPlaySecs < (PRODUCT ? MIN_END_CARD_SECS : MIN_FEEDBACK_SECS)) return;
    const remaining = video.duration - video.currentTime;
    if (!video.ended && !(Number.isFinite(remaining) && remaining < END_WINDOW_SECS && remaining >= 0)) return;
    this.feedbackDone = true;
    if (PRODUCT) {
      void this.openEndCard();
      return;
    }
    this.feedback = { stage: 'enjoy', until: performance.now() + FEEDBACK_MS, enjoy: null };
    this.finishEpisode();
    this.lastKey = '';
  }

  // ---- The end card ----

  /** Settles the day's totals, pays the daily goal if it is done, and then shows the card. */
  private async openEndCard(): Promise<void> {
    this.sendProgress();
    // These go through the background one after another, so the claim sees the time just sent.
    const paid = await this.act({ type: 'claimQuest', id: 'goal' });
    const p = await loadProgress(this.language);
    const now = Date.now();
    const goal = goalMinutes(p);
    const today = minutesToday(p, now);
    const done = today >= goal;
    const pct = understoodPct(p, now);
    this.endCard = {
      until: performance.now() + END_CARD_MS,
      basePace: this.session?.pace ?? 1,
      headline: done ? 'Goal done!' : 'Episode done!',
      minutes: Math.max(1, Math.round(this.epPlaySecs / 60)),
      streak: done ? streakNow(p, now) : null,
      toGoal: Math.max(0, goal - today),
      gems: paid.gems ?? 0,
      understood: pct === null ? null : { pct, delta: understoodDelta(p, now) },
      quiz: buildQuiz(this.session?.seenInEpisode() ?? []),
      picked: null,
      feedback: null,
      rating: 'right',
    };
    this.lastKey = '';
  }

  private async pickAnswer(answer: string): Promise<void> {
    const card = this.endCard;
    const quiz = card?.quiz;
    if (!card || !quiz || card.picked !== null) return;
    card.picked = answer;
    card.until = performance.now() + END_CARD_MS;
    if (answer === quiz.correct) {
      await this.act({ type: 'check', correct: true, french: quiz.french, english: quiz.correct });
      const quest = (await loadProgress(this.language)).quests.items.find((q) => q.id === 'check');
      card.feedback = `Nice. ${Math.floor(quest?.progress ?? 1)} of ${quest?.target ?? 3} right today.`;
    } else {
      // A word that was missed goes into your words, so it comes back to be watered.
      await this.act({ type: 'check', correct: false, french: quiz.french, english: quiz.correct });
      await this.act({ type: 'save', french: quiz.french, english: quiz.correct });
      card.feedback = `Close! It means "${quiz.correct}". Saved to your words.`;
    }
    this.lastKey = '';
  }

  /** "Too easy" asks for more French, "Too hard" for less, "Just right" goes back to how it was. */
  private rate(rating: Rating): void {
    const card = this.endCard;
    if (!card) return;
    card.rating = rating;
    card.until = performance.now() + END_CARD_MS;
    const base = PACES.reduce((best, v, i) => (Math.abs(v - card.basePace) < Math.abs(PACES[best]! - card.basePace) ? i : best), 0);
    const target = PACES[Math.max(0, Math.min(PACES.length - 1, base + (rating === 'easy' ? 1 : rating === 'hard' ? -1 : 0)))]!;
    if (this.session) this.session.pace = target;
    void browser.storage.local.set({ [PACE_KEY]: target });
    this.lastKey = '';
  }

  private endCardProps(): EndCardProps | null {
    const card = this.endCard;
    if (!card) return null;
    return {
      language: this.language,
      box: { width: this.box.width, height: this.box.height },
      headline: card.headline,
      minutes: card.minutes,
      streak: card.streak,
      toGoal: card.toGoal,
      understood: card.understood,
      quiz: card.quiz,
      picked: card.picked,
      feedback: card.feedback,
      rating: card.rating,
      onPick: (answer) => void this.pickAnswer(answer),
      onRate: (rating) => this.rate(rating),
      onClose: () => {
        this.endCard = null;
        this.lastKey = '';
      },
    };
  }

  private endCardSignature(): string {
    const { until: _until, ...rest } = this.endCard ?? ({ until: 0 } as NonNullable<typeof this.endCard>);
    return this.endCard ? JSON.stringify(rest) : '';
  }

  /**
   * The "Turn on English subtitles" card, on services where the viewer has to: once the video has played for a
   * few seconds with no subtitle file and no caption seen. It closes the moment either shows up, and never comes
   * back once English has been seen on this service.
   */
  private subtitlePromptProps(): CaptionProps['subtitlePrompt'] {
    if (!PRODUCT || !this.adapter.needsSubtitlePrompt || this.englishSeen || !this.onWatchPage) return null;
    // Subtitles are on the moment a file arrives or any caption shows in the player: the card goes away without a click.
    if (this.store.totalChunks > 0 || this.nativeText !== '' || this.epPlaySecs < PROMPT_AFTER_SECS || this.adapter.adPlaying()) return null;
    if (performance.now() < this.promptQuietUntil) return null;
    return {
      service: SERVICE_INFO[this.adapter.id].name,
      // They say they are on: look again in a few seconds, and ask again if nothing has arrived.
      onOn: () => {
        this.promptQuietUntil = performance.now() + PROMPT_RECHECK_MS;
        this.lastKey = '';
      },
      onLater: () => {
        this.promptQuietUntil = Infinity;
        this.lastKey = '';
      },
    };
  }

  /** Subtitles arrived, so they are on: remember that for this service. */
  private noteEnglishSeen(): void {
    if (this.englishSeen || !this.adapter.needsSubtitlePrompt) return;
    this.englishSeen = true;
    void browser.storage.local.set({ [`englishSeen:${this.adapter.id}`]: true });
  }

  private saveTips(): void {
    void browser.storage.local.set({ [TIPS_KEY]: this.tips });
  }

  /**
   * The first-time tip to show now, if any: "Hover this word" until they hover one, then "Hold E for the full English
   * line" until they have held E (or it has been up for a while). Each appears once ever, next to a changed word.
   */
  private currentTip(wordOnScreen: boolean): 'hover' | 'reveal' | null {
    if (!PRODUCT || this.hover || !wordOnScreen) return null;
    if (!this.tips.hover) return 'hover';
    if (this.tips.reveal || this.revealing) return null;
    const now = performance.now();
    this.revealTipSince ??= now;
    if (now - this.revealTipSince > REVEAL_TIP_MS) {
      this.tips.reveal = true;
      this.saveTips();
      return null;
    }
    return 'reveal';
  }

  private feedbackProps(): CaptionProps['feedback'] {
    const card = this.feedback;
    if (!card) return null;
    return {
      stage: card.stage,
      onEnjoy: (value) => {
        card.enjoy = value;
        card.stage = 'follow';
        card.until = performance.now() + FEEDBACK_MS;
        this.lastKey = '';
      },
      onFollow: (follow) => {
        if (card.enjoy !== null) this.emit({ kind: 'rate', enjoy: card.enjoy, follow });
        card.stage = 'thanks';
        card.until = performance.now() + 1500;
        this.lastKey = '';
      },
    };
  }

  /** Dev panel: saves this episode's English lines to a local file, for the model eval. */
  private exportLines(): number {
    const lines = this.session?.exportLines() ?? [];
    if (lines.length === 0) return 0;
    const blob = new Blob([JSON.stringify({ video: this.episode, lines })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `subtitle-lines${this.episode.replaceAll('/', '-')}.json`;
    // The link must be on the page, and the file must outlive the click.
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return lines.length;
  }

  // ---- The hover card ----

  private anchorOf(rect: DOMRect) {
    const { box } = this;
    return { x: rect.left + rect.width / 2 - box.left, top: rect.top - box.top, bottom: rect.bottom - box.top };
  }

  /** The pointer is on a French word: pause the video and show what it means. */
  private onWord = (unit: RunUnit, rect: DOMRect): void => {
    clearTimeout(this.hoverTimer);
    const anchor = this.anchorOf(rect);
    if (this.hover && unitKey(this.hover.unit) === unitKey(unit)) {
      this.hover.anchor = anchor;
      return;
    }
    const video = this.watchedVideo;
    // Only a pause we caused is undone afterwards. If the viewer had paused, it stays paused.
    const weWillPause = this.prefs.pauseOnHover && !!video && !video.paused;
    if (weWillPause) video.pause();
    if (!this.tips.hover) {
      this.tips.hover = true;
      this.saveTips();
    }
    this.hover = { unit, anchor, paused: this.hover?.paused || weWillPause, saved: !!this.progress?.saved.some((w) => wordKey(w) === wordKey(unit)) };
    void this.fetchLookup(unit);
    // Looking a word up means it wasn't known, which weakens it in the word list.
    void this.act({ type: 'hover', french: unit.french, english: unit.english });
    this.lastKey = '';
  };

  private onWordLeave = (): void => this.scheduleClose();

  private scheduleClose(): void {
    clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(() => this.closeHover(), HOVER_GRACE_MS);
  }

  private closeHover(): void {
    clearTimeout(this.hoverTimer);
    const hover = this.hover;
    if (!hover) return;
    this.hover = null;
    const video = this.watchedVideo;
    if (hover.paused && video?.paused && !video.ended) void video.play().catch(() => undefined);
    this.lastKey = '';
  }

  private async fetchLookup(unit: RunUnit): Promise<void> {
    const key = unitKey(unit).toLowerCase();
    const known = this.lookups.get(key);
    if (known && known !== 'failed') return;
    this.lookups.set(key, 'pending');
    try {
      const reply = (await browser.runtime.sendMessage({ type: LOOKUP_MESSAGE, request: { lang: this.language, french: unit.french, english: unit.english, line: unit.line } })) as { ok?: boolean; result?: unknown } | undefined;
      this.lookups.set(key, reply?.ok && isLookup(reply.result) ? reply.result : 'failed');
    } catch {
      this.lookups.set(key, 'failed');
    }
    this.lastKey = '';
  }

  /** Whether the browser has a voice for the language being learned. */
  private hasVoice(): boolean {
    return typeof speechSynthesis !== 'undefined' && pickVoice(speechSynthesis.getVoices(), this.language) !== null;
  }

  private speak(unit: RunUnit): void {
    if (typeof speechSynthesis === 'undefined') return;
    const voice = pickVoice(speechSynthesis.getVoices(), this.language);
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(unit.french);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }

  private saveHovered(): void {
    const hover = this.hover;
    if (!hover || hover.saved) return;
    hover.saved = true;
    void this.act({ type: 'save', french: hover.unit.french, english: hover.unit.english });
    this.lastKey = '';
  }

  private knowHovered(): void {
    const hover = this.hover;
    if (!hover) return;
    this.session?.markKnown(hover.unit.lemmas);
    this.toast = 'Marked as known';
    this.toastUntil = performance.now() + TOAST_MS;
    this.closeHover();
  }

  private paceIndex(): number {
    const current = this.session?.pace ?? 1;
    return PACES.reduce((best, v, i) => (Math.abs(v - current) < Math.abs(PACES[best]! - current) ? i : best), 0);
  }

  private stepPace(delta: -1 | 1): void {
    const next = PACES[this.paceIndex() + delta];
    if (next === undefined) return;
    if (this.session) this.session.pace = next;
    void browser.storage.local.set({ [PACE_KEY]: next });
    this.lastKey = '';
  }

  private hoverProps(): HoverProps | null {
    const hover = this.hover;
    if (!hover) return null;
    const now = Date.now();
    const p = this.progress;
    const at = this.paceIndex();
    return {
      state: {
        unit: hover.unit,
        anchor: hover.anchor,
        lookup: this.lookups.get(unitKey(hover.unit).toLowerCase()) ?? 'pending',
        saved: hover.saved,
        language: this.language,
        paused: hover.paused && !!this.watchedVideo?.paused,
        canSpeak: this.hasVoice(),
      },
      box: { width: this.box.width, height: this.box.height },
      mini: { streak: p ? streakNow(p, now) : 0, minutes: p ? minutesToday(p, now) : 0, goal: p ? goalMinutes(p) : 20, canEasier: at > 0, canHarder: at < PACES.length - 1 },
      onSpeak: () => this.speak(hover.unit),
      onSave: () => this.saveHovered(),
      onKnow: () => this.knowHovered(),
      onEasier: () => this.stepPace(-1),
      onHarder: () => this.stepPace(1),
      onReport: () => {
        this.onReport();
        this.closeHover();
      },
      onEnter: () => clearTimeout(this.hoverTimer),
      onLeave: () => this.scheduleClose(),
    };
  }

  /** Everything on the hover card that can change, so the layer redraws when it does. */
  private hoverSignature(): string {
    const props = this.hoverProps();
    return props ? JSON.stringify([props.state, props.mini]) : '';
  }

  private onKey(event: KeyboardEvent, down: boolean): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    // With the card open, S, K and Escape belong to it, not to Netflix.
    if (this.hover && (key === SAVE_KEY || key === KNOW_KEY || key === 'escape')) {
      event.preventDefault();
      event.stopPropagation();
      if (down && !event.repeat) {
        if (key === SAVE_KEY) this.saveHovered();
        else if (key === KNOW_KEY) this.knowHovered();
        else this.closeHover();
      }
      return;
    }
    if (key === REPORT_KEY && down && !event.repeat) {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))) return;
      this.onReport();
      return;
    }
    if (key !== REVEAL_KEY) return;
    if (down && !this.tips.reveal) {
      this.tips.reveal = true;
      this.saveTips();
    }
    if (down && !this.revealing) {
      // Remember what is being revealed, to record how long the English is held and how fast the line is.
      const french = this.frenchNow();
      this.revealStart = french ? { at: performance.now(), tier: french.tier, wps: french.wps } : null;
    } else if (!down && this.revealStart) {
      const { at, tier, wps } = this.revealStart;
      this.revealStart = null;
      this.emit({
        kind: 'reveal',
        tier,
        hour: this.hourRounded(),
        wps: Math.min(100, Math.round(wps * 100) / 100),
        ms: Math.min(600_000, Math.round(performance.now() - at)),
      });
    }
    this.revealing = down;
  }

  start(): void {
    this.wanted = true;
    // Until the welcome page is finished, the tester build leaves Netflix completely alone.
    if (this.running || this.failed || this.needsSetup) return;
    this.running = true;
    this.settle();
    this.beginTrackRecovery();
    this.command('ensure-english');
    this.measureTimer = setInterval(() => this.guard(() => this.measure()), MEASURE_MS);
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    // A stop caused by missing setup keeps `wanted`, so finishing setup starts it at once.
    if (!this.needsSetup) this.wanted = false;
    if (!this.running) return;
    this.session?.flush();
    this.emitTick();
    this.sendEvents();
    this.teardown();
    this.command('restore-track');
  }

  private teardown(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    clearInterval(this.measureTimer);
    this.nativeObserver?.disconnect();
    this.nativeObserver = null;
    this.watchedNative = null;
    this.hideStyle.remove();
    this.host.remove();
    this.lastKey = '';
    clearTimeout(this.hoverTimer);
    this.hover = null;
  }

  private fail(error: unknown): void {
    console.warn('[subtitle-learning] caption layer stopped:', error);
    this.failed = true;
    this.epRestarts++;
    if (browser.runtime?.id) {
      this.emit({ kind: 'error', message: String(error).replace(/\s+/g, ' ').slice(0, 160), build: browser.runtime.getManifest().version });
      this.sendEvents();
    }
    this.teardown();
    // Once the extension itself has been reloaded, this copy can't recover.
    if (!browser.runtime?.id) return;
    void browser.storage.local.set({ [LAST_ERROR_KEY]: `${new Date().toISOString().slice(11, 19)} · ${String(error)}` });
    if (this.restarts++ < MAX_RESTARTS) {
      setTimeout(() => {
        this.failed = false;
        this.start();
      }, RESTART_AFTER_MS);
    }
  }

  private guard(fn: () => void): void {
    try {
      fn();
    } catch (error) {
      this.fail(error);
    }
  }

  private command(command: CommandMessage['command']): void {
    const message: CommandMessage = { type: COMMAND_MESSAGE, command };
    window.postMessage(message, window.location.origin);
  }

  private settle(): void {
    this.settleUntil = performance.now() + SETTLE_MS;
  }

  private beginTrackRecovery(): void {
    this.lastRecovery = performance.now();
    this.recoveries = 0;
  }

  /**
   * Netflix can ignore or undo a track change while the player starts or during a
   * pre-roll ad, and a file can download before we are listening. So until a file
   * arrives, keep asking; if English already looks on, make Netflix fetch it again.
   */
  private recoverTrack(): void {
    if (this.store.totalChunks > 0 || !this.watchedVideo) return;
    if (!this.adapter.isWatchPage() || this.recoveries >= MAX_RECOVERIES) return;
    const now = performance.now();
    if (now - this.lastRecovery < RECOVER_EVERY_MS) return;
    this.lastRecovery = now;
    this.recoveries++;
    if (this.trackStatus === 'kept') this.epRefetches++;
    this.command(this.trackStatus === 'kept' ? 'refresh-track' : 'ensure-english');
  }

  private checkEpisode(): void {
    const key = this.adapter.pageKey();
    if (key === this.episode) return;
    const wasWatching = this.onWatchPage;
    this.episode = key;
    this.onWatchPage = this.adapter.isWatchPage();
    // Coming from the browse page, a file already fetched for this title stays.
    if (wasWatching) this.store.nextEpisode();
    this.passthrough = false;
    this.trackStatus = null;
    this.syncErrors = [];
    this.settle();
    this.beginTrackRecovery();
    this.lastLayout = null;
    log('episode changed');
    if (this.running && this.onWatchPage) this.command('ensure-english');
  }

  private onMessage(event: MessageEvent<SubtitleMessage | TrackStatusMessage>): void {
    if (event.source !== window) return;
    const data = event.data;
    try {
      if (IS_DEV && (data as { type?: string })?.type === DEV_COMMAND_MESSAGE) {
        const command = data as unknown as { action: string; hour?: number };
        if (command.action === 'export') this.exportLines();
        if (command.action === 'jump' && this.session) {
          this.session.relaxTicks = (command.hour ?? 0) > 0;
          void browser.storage.local.set({ [RELAX_TICKS_KEY]: this.session.relaxTicks });
          this.session.jump(command.hour ?? 0, false, this.watchedVideo?.currentTime ?? 0);
        }
        return;
      }
      if (data?.type === TRACK_STATUS_MESSAGE) {
        log('track status:', data.status);
        this.trackStatus = data.status;
        // A track list can lack English for a moment, such as during an ad. Only a
        // title with no subtitle file at all is left alone, and that keeps being rechecked.
        this.passthrough = data.status === 'no-english' && this.store.totalChunks === 0;
        return;
      }
      if (data?.type !== SUBTITLE_MESSAGE) return;
      this.checkEpisode();
      const parsed = parseSubtitle(data.format, data.body);
      const { cues } = parsed;
      const language = parsed.language ?? data.language ?? null;
      if (language && !language.toLowerCase().startsWith('en')) return;
      // Away from the player, keep only episode files (Netflix can fetch one just
      // before the URL changes), which skips the short trailers on the browse page.
      if (!this.adapter.isWatchPage() && !isEpisodeLength(cues)) return;
      if (parsed.piece) {
        if (this.store.addPiece(cues) > 0) {
          this.passthrough = false;
          this.noteEnglishSeen();
        }
        return;
      }
      if (this.store.addChunk(cues, parsed.absolute)) {
        this.passthrough = false;
        this.noteEnglishSeen();
        log(`file ${this.store.totalChunks}: ${cues.length} cues, ${cues[0]?.begin.toFixed(2)}–${cues.at(-1)?.end.toFixed(2)} s, video at ${data.currentTime?.toFixed(2)} s`);
      }
    } catch (error) {
      log('could not read message', error);
    }
  }

  /** Watches only Netflix's caption element, re-finding it if Netflix replaces it. */
  private watchNative(): void {
    const { native } = this.adapter;
    const el = native.watch ? native.watch() : document.querySelector<HTMLElement>(native.root);
    if (el === this.watchedNative) return;
    this.nativeObserver?.disconnect();
    this.watchedNative = el;
    this.nativeObserver = null;
    if (!el) return;
    this.nativeObserver = new MutationObserver(() => this.guard(() => this.readNative()));
    this.nativeObserver.observe(el, { childList: true, subtree: true, characterData: true });
    this.readNative();
  }

  private readNative(): void {
    const watched = this.watchedNative;
    const { read } = this.adapter.native;
    const text = watched ? (read ? read(watched) : watched.innerText.trim()) : '';
    if (text === this.nativeText) return;
    this.nativeText = text;
    this.sampleNativeStyle();

    const video = this.watchedVideo;
    if (!text || !video || video.seeking) return;
    const offset = this.store.anchor(text, video.currentTime);
    if (offset !== null) log(`caption anchored at offset ${offset.toFixed(3)} s`);
    if (!video.paused && performance.now() >= this.settleUntil) {
      const error = this.store.syncError(text, video.currentTime);
      if (error !== null && Math.abs(error) < 2) {
        this.syncErrors.push(error);
        if (this.syncErrors.length > SYNC_SAMPLES) this.syncErrors.shift();
      }
    }
  }

  /** Copies type and placement from Netflix's caption while it has one on screen. */
  private sampleNativeStyle(): void {
    const container = this.watchedNative?.querySelector<HTMLElement>(this.adapter.native.text) ?? null;
    const { box } = this;
    if (!container || !this.nativeText || box.height === 0) {
      this.nativePlacement = null;
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.height === 0) {
      this.nativePlacement = null;
      return;
    }
    const x = (rect.left + rect.width / 2 - box.left) / box.width;
    if (rect.top + rect.height / 2 < box.top + box.height / 2) {
      this.nativePlacement = { x, y: 'top', offset: (rect.top - box.top) / box.height };
    } else {
      const offset = (box.top + box.height - rect.bottom) / box.height;
      this.nativePlacement = { x, y: 'bottom', offset };
      this.bottomOffset = offset;
    }

    const { style } = this.adapter.native;
    const textEl = (style ? container.querySelector<HTMLElement>(style) : null) ?? container;
    const computed = getComputedStyle(textEl);
    const fontPx = parseFloat(computed.fontSize);
    if (fontPx > 0) {
      this.style = {
        fontRatio: fontPx / box.height,
        color: computed.color,
        fontFamily: computed.fontFamily,
        fontWeight: computed.fontWeight,
        textShadow: computed.textShadow === 'none' ? DEFAULT_CAPTION_STYLE.textShadow : computed.textShadow,
      };
    }
  }

  private watchVideo(video: HTMLVideoElement | null): void {
    if (video === this.watchedVideo) return;
    this.watchedVideo = video;
    video?.addEventListener('seeking', () => {
      this.settle();
      if (video.currentTime < this.lastPlayTime - 1) this.noteStruggle('rewind');
    });
    video?.addEventListener('seeked', () => this.settle());
    video?.addEventListener('pause', () => {
      if (!video.seeking && !video.ended) this.noteStruggle('pause');
    });
  }

  /** The slower work: runs a few times a second rather than every frame. */
  private measure(): void {
    this.checkEpisode();
    this.watchVideo(this.adapter.video());
    if (this.watchedVideo) {
      const r = this.watchedVideo.getBoundingClientRect();
      this.box = { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    this.watchNative();
    this.sampleNativeStyle();
    this.recoverTrack();
    this.syncSession();
  }

  /** Keeps the learning session on the current episode and playback position. */
  private syncSession(): void {
    const session = this.session;
    const video = this.watchedVideo;
    const videoId = this.adapter.episodeId();
    if (!session || !video || !videoId) return;
    session.setEpisode(videoId);
    if (videoId !== this.episodeId) this.resetEpisode(videoId);

    const layout = this.store.layoutKey();
    if (layout !== this.lastLayout) {
      this.lastLayout = layout;
      const build = ++this.layoutBuild;
      void buildLines(this.store.timeline()).then((lines) => {
        if (build === this.layoutBuild) session.setLines(lines, video.currentTime);
      });
    }
    const counting = !video.paused && !video.seeking && document.visibilityState === 'visible' && !this.adapter.adPlaying();
    session.tick(video.currentTime, counting);

    const now = performance.now();
    const dt = Math.min(1, (now - this.lastCountAt) / 1000);
    this.lastCountAt = now;
    if (counting) {
      this.playSecs += dt;
      this.epPlaySecs += dt;
    }
    this.lastPlayTime = video.currentTime;
    if (now - this.lastTickAt >= TICK_EVERY_MS) {
      this.emitTick();
      this.sendEvents();
    }
    // Expire the small messages, and redraw once so they disappear.
    if (this.toast && now > this.toastUntil) {
      this.toast = null;
      this.lastKey = '';
    }
    if (this.feedback && now > this.feedback.until) {
      this.feedback = null;
      this.lastKey = '';
    }
    if (this.endCard && now > this.endCard.until) {
      this.endCard = null;
      this.lastKey = '';
    }
    // Playing again well before the end (they went back, or the next thing started) closes it too.
    if (this.endCard && !video.ended && Number.isFinite(video.duration) && video.duration - video.currentTime > END_WINDOW_SECS + 10) {
      this.endCard = null;
      this.lastKey = '';
    }
    this.maybeAskFeedback(video);
  }

  private displayLines(cue: Cue): Run[][] {
    const hybrid = this.session?.linesFor(cue);
    if (!hybrid) return cue.lines;
    return this.revealing ? [...hybrid, [{ text: cue.text.replace(/\n/g, ' '), reveal: true }]] : hybrid;
  }

  private frame = (): void => {
    if (!this.running) return;
    this.frameId = requestAnimationFrame(this.frame);
    this.guard(() => this.draw());
  };

  private draw(): void {
    // After the extension is reloaded, this copy of the code can no longer use its APIs.
    if (!browser.runtime?.id) throw new Error('extension was reloaded; reload this tab');
    if (IS_DEV && document.documentElement.dataset.subtitleLearningFail) throw new Error('forced failure');
    if (this.watchedVideo === null) this.measure();
    const video = this.watchedVideo;
    if (!video?.isConnected || !this.adapter.isWatchPage() || this.passthrough || this.adapter.adPlaying()) {
      this.watchVideo(null);
      this.host.remove();
      this.hideStyle.remove();
      // Leaving the player takes the end card with it.
      this.endCard = null;
      this.lastKey = '';
      return;
    }
    if (this.box.height === 0) this.measure();

    const t = video.currentTime;
    const settling = video.seeking || performance.now() < this.settleUntil;
    const active = this.store.activeAt(t);
    const source = chooseSource(active, this.nativeText, settling);
    const debug = IS_DEV ? this.debugLabel(source, t) : undefined;
    const shown = active.map((cue) => ({ ...cue, lines: this.displayLines(cue) }));
    this.noteFrench(video.paused);

    const tip = this.currentTip(shown.some((c) => c.lines.some((l) => l.some((r) => r.unit))));
    const key = JSON.stringify([source, shown.map((c) => c.lines), this.nativeText, this.nativePlacement, this.box, this.style, debug, this.toast, this.feedback?.stage, this.hoverSignature(), this.endCardSignature(), !!this.subtitlePromptProps(), tip]);
    if (key === this.lastKey) return;
    this.lastKey = key;

    const blocks = buildBlocks(source, shown, this.nativeText, this.nativePlacement, this.bottomOffset);
    render(
      <Caption blocks={blocks} box={this.box} style={this.style} debug={debug} toast={this.toast ?? undefined} feedback={this.feedbackProps()} subtitlePrompt={this.subtitlePromptProps()} tint={this.prefs.tint} product={PRODUCT} hover={this.hoverProps()} endCard={this.endCardProps()} tip={tip} onWord={PRODUCT ? this.onWord : undefined} onWordLeave={this.onWordLeave} />,
      this.mount,
    );

    // Stay inside the fullscreen element so the layer survives fullscreen.
    const parent = document.fullscreenElement ?? document.body;
    if (this.host.parentElement !== parent) parent.append(this.host);
    // Netflix's captions are hidden only once ours are actually drawn.
    if (blocks.length > 0 && !this.hideStyle.isConnected) document.documentElement.append(this.hideStyle);
  }

  /** Notes when a new piece of French reaches the screen, for the struggle signals and time-to-first-French. */
  private noteFrench(paused: boolean): void {
    if (!IS_TESTER || paused) return;
    const french = this.frenchNow();
    if (!french) return;
    // A pause on French that was already showing doesn't restart the clock.
    const seen = this.frenchSeen;
    if (!seen || seen.tier !== french.tier || seen.wps !== french.wps) {
      this.frenchSeen = { at: performance.now(), tier: french.tier, wps: french.wps, flagged: false };
    }
    if (this.epFirstFrench === null) this.epFirstFrench = (performance.now() - this.epStartedAt) / 1000;
  }

  private debugLabel(source: string, t: number): string {
    const sync = syncSummary(this.syncErrors);
    const syncText = sync ? `sync ${sync.median}/${sync.p95} ms` : 'sync –';
    const build = `v${browser.runtime.getManifest().version} ${__BUILD_TIME__}`;
    return `${build} · ${source} · ${this.store.describe()} · track ${this.trackStatus ?? '?'} · ${syncText} · ${t.toFixed(1)} s${this.session ? ` · ${this.session.describe()}` : ''}`;
  }
}

/** A meaning from the service, checked before it is shown. */
function isLookup(value: unknown): value is LookupResponse {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  const text = (x: unknown) => typeof x === 'string' && x.length > 0 && x.length <= 120;
  return text(v.lemma) && text(v.pos) && text(v.ipa) && text(v.gloss) && (v.gender === 'm' || v.gender === 'f' || v.gender === null);
}

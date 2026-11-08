// A plain development panel. The real controls are designed in Phase 4.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { WORDS_PER_HOUR } from '../../src/engine/constants';
import { createState } from '../../src/engine/s6r';
import { IS_TESTER } from '../../src/config';
import { ProductPopup } from '../../src/popup/ProductPopup';
import { ACTIVE_LANGUAGE_KEY, LANGUAGE_INFO, LANGUAGES, type Language, learnerKey, progressKey } from '../../src/languages';
import { demoProgress } from '../../src/progress/demo';
import { loadActiveLanguage, sendAction } from '../../src/progress/storage';
import { deserializeState, serializeState } from '../../src/learning/session';
import {
  DELETE_MESSAGE,
  ENABLED_KEY,
  EVENTS_MESSAGE,
  EXPORT_LINES_MESSAGE,
  EXPOSURE_KEY,
  INVITE_KEY,
  isEnabledValue,
  JUMP_KEY,
  type JumpRequest,
  LAST_ERROR_KEY,
  PACE_KEY,
  RELAX_TICKS_KEY,
  SETUP_KEY,
  STATUS_MESSAGE,
  type TabStatus,
  USAGE_KEY,
} from '../../src/settings';
import { shownItemCount, type ExposureStore } from '../../src/study/exposure';
import { phaseForDue } from '../../src/study/round';
import { dueCheck, type Usage } from '../../src/study/usage';

const STAGES = [20, 90, 175, 350, 550];
const PACES: [string, number][] = [['Gentle', 0.75], ['Balanced', 1], ['Immersive', 1.2]];
const style = `
  body { margin: 0; font: 13px/1.4 system-ui, sans-serif; width: 270px; color: #191816; background: #f3eee5; }
  main { padding: 12px; display: grid; gap: 10px; }
  .row { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
  button { font: inherit; padding: 3px 7px; border: 1px solid #6f6a62; background: none; border-radius: 3px; cursor: pointer; }
  button.on { background: #191816; color: #f3eee5; }
  small { color: #6f6a62; display: block; }
  .status { padding: 6px 8px; border: 1px solid #d9d2c5; border-radius: 3px; }
`;

async function activeTab() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function statusText(tab: { url?: string } | undefined, status: TabStatus | null): string {
  if (!tab?.url?.startsWith('https://www.netflix.com/')) return 'Go to a Netflix tab to use this.';
  if (!tab.url.includes('/watch')) return 'Open an episode on Netflix.';
  if (!status) return 'Not connected. Reload the Netflix tab.';
  if (status.needsSetup) return 'Finish the welcome page to start.';
  if (!status.running) return 'Switched off.';
  if (status.lines === 0) return 'Connected. Waiting for subtitles (ads play first).';
  if (status.stopped === 'over_budget') return `${status.lines} lines. Daily spending cap reached, staying in English.`;
  if (status.stopped === 'unconfigured') return `${status.lines} lines. No translation service set up.`;
  return `Working. ${status.translated} of ${status.lines} lines translated.`;
}

/** The tester's extras: finishing setup, the recall check, a problem report, and deleting their data. */
function TesterPanel() {
  const [setUp, setSetUp] = useState<boolean | null>(null);
  const [due, setDue] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [lastError, setLastError] = useState('');

  useEffect(() => {
    void browser.storage.local.get([SETUP_KEY, INVITE_KEY, USAGE_KEY, EXPOSURE_KEY, LAST_ERROR_KEY]).then((s) => {
      setSetUp(Boolean(s[SETUP_KEY] && s[INVITE_KEY]));
      setLastError(String(s[LAST_ERROR_KEY] ?? ''));
      const usage = s[USAGE_KEY] as Usage | undefined;
      const exposure = s[EXPOSURE_KEY] as ExposureStore | undefined;
      const phase = usage ? phaseForDue(dueCheck(usage, exposure ? shownItemCount(exposure) : 0, Date.now())) : null;
      setDue(phase);
    });
  }, []);

  const open = (page: string) => void browser.tabs.create({ url: browser.runtime.getURL(page as '/popup.html') });
  // Counters and the build only. Never any subtitle or title text.
  const sendProblem = async () => {
    const build = browser.runtime.getManifest().version;
    const message = (lastError || 'No error recorded').replace(/\d{1,2}:\d{2}:\d{2} · /, '').slice(0, 160);
    await browser.runtime.sendMessage({ type: EVENTS_MESSAGE, events: [{ at: Date.now(), event: { kind: 'problem', message, build } }] }).catch(() => undefined);
    setNote('Sent. Thank you.');
  };
  const deleteAll = async () => {
    const reply = (await browser.runtime.sendMessage({ type: DELETE_MESSAGE }).catch(() => null)) as { ok: boolean } | null;
    setConfirming(false);
    setNote(reply?.ok ? 'Everything about you was deleted. The extension is off until you set it up again.' : "Couldn't reach the service. Nothing was deleted; try again.");
    if (reply?.ok) setSetUp(false);
  };

  return (
    <>
      {setUp === false && <button class="on" data-testid="open-welcome" onClick={() => open('/welcome.html')}>Finish setup</button>}
      {setUp && due && (
        <div class="status" data-testid="check-ready">
          A 2-minute check is ready. <button onClick={() => open(`/check.html?phase=${due}`)}>Start</button>
        </div>
      )}
      {setUp && <small>On Netflix: hold E to see the English. Press R if the French on screen is wrong.</small>}
      {setUp && (
        <div class="row">
          <button data-testid="send-problem" onClick={() => void sendProblem()}>Send a problem</button>
          {confirming ? (
            <>
              <button data-testid="confirm-delete" onClick={() => void deleteAll()}>Yes, delete my data</button>
              <button onClick={() => setConfirming(false)}>Cancel</button>
            </>
          ) : (
            <button data-testid="delete" onClick={() => setConfirming(true)}>Delete my data</button>
          )}
        </div>
      )}
      {note && <small data-testid="note">{note}</small>}
    </>
  );
}

function Panel() {
  const [enabled, setEnabled] = useState(true);
  const [hour, setHour] = useState(0);
  const [pace, setPace] = useState(1);
  const [status, setStatus] = useState('Checking...');
  const [exported, setExported] = useState('');
  const [lastError, setLastError] = useState('');
  const [language, setLanguage] = useState<Language>('fr');

  /** Reads the panel's numbers for a language: its hour, and the settings that apply to every language. */
  const loadFor = async (which: Language) => {
    const s = await browser.storage.local.get([ENABLED_KEY, learnerKey(which), PACE_KEY, LAST_ERROR_KEY]);
    setLastError(String(s[LAST_ERROR_KEY] ?? ''));
    setEnabled(isEnabledValue(s[ENABLED_KEY]));
    setHour(((s[learnerKey(which)] as { wordsParsed?: number } | undefined)?.wordsParsed ?? 0) / WORDS_PER_HOUR);
    setPace(Number(s[PACE_KEY]) || 1);
  };

  useEffect(() => {
    void loadActiveLanguage().then((which) => {
      setLanguage(which);
      void loadFor(which);
    });
    const refresh = async () => {
      const tab = await activeTab();
      const reply = tab?.id === undefined ? null : await browser.tabs.sendMessage(tab.id, { type: STATUS_MESSAGE }).catch(() => null);
      setStatus(statusText(tab, (reply as TabStatus | null) ?? null));
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 2000);
    return () => clearInterval(timer);
  }, []);

  const toggle = () => {
    void browser.storage.local.set({ [ENABLED_KEY]: !enabled });
    setEnabled(!enabled);
  };
  const jump = async (to: number, reset = false) => {
    // Saved here too, so it holds even with no Netflix tab open.
    const key = learnerKey(language);
    const stored = await browser.storage.local.get(key);
    const next = createState(to);
    if (!reset) next.lemmaCounts = deserializeState(stored[key])?.lemmaCounts ?? next.lemmaCounts;
    const request: JumpRequest = { hour: to, reset, nonce: Date.now() };
    // Stages reached without learning the words before them skip the tick gate.
    await browser.storage.local.set({ [key]: serializeState(next), [JUMP_KEY]: request, [RELAX_TICKS_KEY]: to > 0 });
    setHour(to);
  };
  const choosePace = (value: number) => {
    void browser.storage.local.set({ [PACE_KEY]: value });
    setPace(value);
  };
  const [demoNote, setDemoNote] = useState('');
  const loadDemo = async () => {
    await browser.storage.local.set({ [progressKey(language)]: demoProgress(Date.now(), language) });
    setDemoNote(`Demo progress loaded for ${LANGUAGE_INFO[language].name}. Click the toolbar icon to see it.`);
  };
  const clearProgress = async () => {
    await browser.storage.local.remove(progressKey(language));
    setDemoNote(`Progress cleared for ${LANGUAGE_INFO[language].name}. The popup starts fresh.`);
  };
  const chooseLanguage = async (which: Language) => {
    await browser.storage.local.set({ [ACTIVE_LANGUAGE_KEY]: which });
    setLanguage(which);
    await loadFor(which);
  };
  // Reloading an installed extension is not a first install, so onboarding doesn't open by itself. This marks it
  // not done for the language being learned (nothing else is lost) and opens it.
  const replayOnboarding = async () => {
    await sendAction({ type: 'onboarding', answers: { done: false } }, language);
    await browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html#step=1') });
  };
  const exportLines = async () => {
    const tab = await activeTab();
    const count = tab?.id === undefined ? null : await browser.tabs.sendMessage(tab.id, { type: EXPORT_LINES_MESSAGE }).catch(() => null);
    setExported(count ? `Saved ${count} lines to your Downloads folder.` : 'Nothing to save yet. Play an episode first, then reload the tab if this persists.');
  };

  return (
    <main>
      <style>{style}</style>
      <div class="status" data-testid="status">{status}</div>
      <button class={enabled ? 'on' : ''} onClick={toggle}>{enabled ? 'On' : 'Off'}</button>
      {IS_TESTER && <TesterPanel />}
      {import.meta.env.DEV && (
        <>
          <div>
            <div data-testid="hour">Learner at hour {hour.toFixed(1)} <small style={{ display: 'inline' }}>of 600</small></div>
            <small>How far along the French course you are. Higher means more French. Drag, or pick a stage.</small>
            <input
              type="range" min="0" max="600" step="1" value={hour} style={{ width: '100%' }}
              onChange={(e) => void jump(Number(e.currentTarget.value))}
            />
            <div class="row">
              {STAGES.map((s) => <button key={s} onClick={() => void jump(s)}>{s} h</button>)}
            </div>
          </div>
          <div>
            <small>How quickly French is added</small>
            <div class="row">
              {PACES.map(([label, value]) => (
                <button key={label} class={pace === value ? 'on' : ''} onClick={() => choosePace(value)}>{label}</button>
              ))}
            </div>
          </div>
          <div class="row">
            <button onClick={() => void jump(0, true)}>Reset progress</button>
            <button onClick={() => void exportLines()}>Export lines</button>
          </div>
          <div class="row" role="group" aria-label="Language being learned">
            {LANGUAGES.map((which) => (
              <button key={which} data-testid={`lang-${which}`} class={language === which ? 'on' : ''} aria-pressed={language === which ? 'true' : 'false'} onClick={() => void chooseLanguage(which)}>{LANGUAGE_INFO[which].name}</button>
            ))}
          </div>
          <div class="row">
            <button data-testid="demo-progress" onClick={() => void loadDemo()}>Demo progress</button>
            <button data-testid="clear-progress" onClick={() => void clearProgress()}>Clear progress</button>
            <button data-testid="replay-onboarding" onClick={() => void replayOnboarding()}>Replay onboarding</button>
          </div>
          {demoNote && <small data-testid="demo-note">{demoNote}</small>}
          {exported && <small data-testid="exported">{exported}</small>}
          {lastError && <small>Last problem: {lastError}</small>}
          <small>French is shown in a warm tint. Hold E on Netflix, with French on screen, to see the English under it.</small>
        </>
      )}
    </main>
  );
}

// The study build keeps its panel. Everything else gets the product popup, except that the development
// build also has the developer panel at popup.html?dev (right-click the icon, then Options).
const showProduct = !IS_TESTER && !(import.meta.env.DEV && new URLSearchParams(location.search).has('dev'));
render(showProduct ? <ProductPopup /> : <Panel />, document.getElementById('app')!);

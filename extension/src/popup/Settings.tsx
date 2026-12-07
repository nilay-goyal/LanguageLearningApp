// Settings. The top of the screen (the account card with the plan strip, and the Learning section) is the design
// (V15 Settings). The sections below it are in the same style but are not drawn yet, so their wording and order are
// proposals: Captions, Where you watch, Help and About, and the account actions.
import { useEffect, useState } from 'preact/hooks';
import { type Account, initialOf, methodName, planOf, trialDaysLeft } from '../account';
import { API_URL } from '../config';
import { WORDS_PER_HOUR } from '../engine/constants';
import { targetDensity } from '../engine/schedule';
import { LANGUAGE_INFO, type Language, learnerKey } from '../languages';
import { deserializeState } from '../learning/session';
import { SERVICE_INFO } from '../platforms/services';
import type { ServiceId } from '../platforms/types';
import { goalMinutes, type Progress, sendAction } from '../progress';
import { DEFAULT_PREFS, PACE_KEY, PACE_STEPS, type Prefs, savePrefs, watchPrefs } from '../settings';
import { COLOR, css, FONT } from '../ui';

const GOALS = [10, 20, 30, 45];
const SERVICES: ServiceId[] = ['netflix', 'prime', 'crave', 'youtube'];

export interface SettingsProps {
  progress: Progress;
  language: Language;
  /** Accounts and the paid plan are on in this build. */
  accountsOn: boolean;
  account: Account | null;
  now: number;
  version: string;
  onBack: () => void;
  /** Open the language switcher. */
  onLanguage: () => void;
  onHow: () => void;
  onGetPro: () => void;
  /** Back to the free plan (a stand-in until billing exists). */
  onLeavePro: () => void;
  onSignOut: () => void;
  /** Delete everything on this computer and start again. */
  onDelete: () => void;
}

const card = (background: string) => css({ background, borderRadius: 26, padding: '16px 16px 6px', margin: '12px 12px 0' });
const heading = css({ margin: '0 0 4px 4px', fontFamily: FONT.display, fontSize: 22, fontWeight: 700, letterSpacing: '-0.6px' });
const rule = '1px solid rgba(18,18,18,0.15)';

function Row({ label, sub, children, onClick, testId, last }: { label: string; sub?: string; children?: preact.ComponentChildren; onClick?: () => void; testId?: string; last?: boolean }) {
  const inner = (
    <>
      <span style={css({ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', textAlign: 'left' })}>
        <span style={css({ fontSize: 15, fontWeight: 600 })}>{label}</span>
        {sub && <span style={css({ fontSize: 13, opacity: 0.8 })}>{sub}</span>}
      </span>
      {children}
    </>
  );
  const style = css({ display: 'flex', alignItems: 'center', gap: 10, minHeight: 56, padding: '6px 4px', borderBottom: last ? 'none' : rule, fontFamily: FONT.body, color: COLOR.ink });
  return onClick ? (
    <button type="button" className="b" data-testid={testId} onClick={onClick} style={css({ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', borderBottom: last ? 'none' : rule, display: 'flex', alignItems: 'center', gap: 10, minHeight: 56, padding: '6px 4px', fontFamily: FONT.body, color: COLOR.ink })}>
      {inner}
    </button>
  ) : (
    <div data-testid={testId} style={style}>{inner}</div>
  );
}

const Chevron = () => (
  <svg width="9" height="14" viewBox="0 0 9 14" aria-hidden="true"><path d="M2 2l5 5-5 5" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
);

/** The black switch with the sun-coloured knob: on is knob right. */
function Switch({ on, onChange, label, testId, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; testId: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on ? 'true' : 'false'}
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      onClick={() => onChange(!on)}
      style={css({ width: 54, height: 32, flex: 'none', borderRadius: 999, border: 'none', padding: 3, background: on ? COLOR.ink : 'rgba(18,18,18,0.25)', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: on ? 'flex-end' : 'flex-start' })}
    >
      <span style={css({ width: 26, height: 26, borderRadius: '50%', background: on ? COLOR.sun : COLOR.white, display: 'block' })} />
    </button>
  );
}

export function Settings({ progress: p, language, accountsOn, account, now, version, onBack, onLanguage, onHow, onGetPro, onLeavePro, onSignOut, onDelete }: SettingsProps) {
  const info = LANGUAGE_INFO[language];
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [pace, setPace] = useState(1);
  const [hour, setHour] = useState(p.onboarding?.startHour ?? 0);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => watchPrefs(setPrefs), []);
  useEffect(() => {
    void browser.storage.local.get([PACE_KEY, learnerKey(language)]).then((s) => {
      setPace(Number(s[PACE_KEY]) || 1);
      const words = deserializeState(s[learnerKey(language)])?.wordsParsed;
      if (words !== undefined) setHour(words / WORDS_PER_HOUR);
    });
  }, [language]);

  const change = (next: Partial<Prefs>) => void savePrefs({ ...prefs, ...next });
  const goal = goalMinutes(p);
  const services = p.onboarding?.services ?? [];
  const plan = planOf(account);
  const daysLeft = trialDaysLeft(account, now);

  // How many words switch: what the course asks for at this point, scaled by the pace they chose.
  const stepIndex = PACE_STEPS.reduce((best, v, i) => (Math.abs(v - pace) < Math.abs(PACE_STEPS[best]! - pace) ? i : best), 0);
  const mix = Math.round(targetDensity(hour, info.profile) * PACE_STEPS[stepIndex]! * 100);
  const nudgePace = (by: number) => {
    const next = PACE_STEPS[Math.max(0, Math.min(PACE_STEPS.length - 1, stepIndex + by))]!;
    setPace(next);
    void browser.storage.local.set({ [PACE_KEY]: next });
  };

  const open = (path: string) => {
    // The Terms and Privacy pages are served by the same service that translates.
    void browser.tabs.create({ url: `${API_URL}${path}` });
  };
  const toggleService = (id: ServiceId) => {
    const next = services.includes(id) ? services.filter((s) => s !== id) : [...services, id];
    if (next.length > 0) void sendAction({ type: 'onboarding', answers: { services: next } }, language);
  };

  return (
    <section data-testid="settings" style={css({ position: 'absolute', inset: 0, zIndex: 4, background: COLOR.cream, borderRadius: 0, overflow: 'hidden', fontFamily: FONT.body, color: COLOR.ink, display: 'flex', flexDirection: 'column' })}>
      <header style={css({ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 14px 10px 14px', borderBottom: `2px solid ${COLOR.ink}`, flex: 'none' })}>
        <button type="button" className="b" aria-label="Back" data-testid="settings-back" onClick={onBack} style={css({ width: 40, height: 40, borderRadius: '50%', border: 'none', background: 'rgba(18,18,18,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 })}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 4L6 9l5 5" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <h1 style={css({ margin: 0, fontFamily: FONT.display, fontSize: 28, fontWeight: 700, letterSpacing: '-0.8px' })}>Settings</h1>
      </header>

      <div data-testid="settings-scroll" tabIndex={0} aria-label="Settings, scroll to see more" style={css({ flex: 1, overflowY: 'auto', paddingBottom: 20 })}>
        {accountsOn && account && (
          <div data-testid="settings-account" style={css({ background: COLOR.sun, borderRadius: 26, padding: 14, margin: '12px 12px 0' })}>
            <div style={css({ display: 'flex', alignItems: 'center', gap: 14, padding: '2px 0 12px' })}>
              <span aria-hidden="true" style={css({ width: 50, height: 50, flex: 'none', borderRadius: '50%', background: COLOR.cream, border: `2px solid ${COLOR.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.display, fontSize: 24, fontWeight: 700 })}>{initialOf(account)}</span>
              <span style={css({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                <span data-testid="settings-name" style={css({ fontFamily: FONT.display, fontSize: 20, fontWeight: 700, letterSpacing: '-0.4px' })}>{account.name}</span>
                <span data-testid="settings-email" style={css({ fontSize: 13 })}>{account.email} · signed in with {methodName(account)}</span>
              </span>
            </div>
            <div style={css({ display: 'flex', alignItems: 'center', gap: 10, background: COLOR.ink, color: COLOR.white, borderRadius: 999, padding: '8px 8px 8px 20px', minHeight: 52, boxSizing: 'border-box' })}>
              <span style={css({ flex: 1, display: 'flex', flexDirection: 'column' })}>
                <span data-testid="settings-plan" style={css({ fontSize: 15, fontWeight: 600 })}>{plan === 'pro' ? 'Pro plan' : 'Free plan'}</span>
                <span style={css({ fontSize: 13, opacity: 0.7, lineHeight: 1.25 })}>{plan === 'pro' ? (daysLeft !== null ? `Free week: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left` : 'Every language, word and freeze') : 'Pro adds more languages, words and freezes'}</span>
              </span>
              <button type="button" className="b" data-testid="settings-pro" onClick={plan === 'pro' ? onLeavePro : onGetPro} style={css({ height: 38, padding: '0 16px', borderRadius: 999, border: 'none', background: COLOR.sun, color: COLOR.ink, fontFamily: FONT.body, fontSize: 15, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' })}>
                {plan === 'pro' ? 'Switch to free' : 'Get Pro'}
              </button>
            </div>
          </div>
        )}

        <div style={card(COLOR.lilac)} data-testid="settings-learning">
          <h2 style={heading}>Learning</h2>
          <Row label="Learning" sub={info.name} onClick={onLanguage} testId="settings-language"><Chevron /></Row>
          <Row label="I speak" sub="English" testId="settings-speak" />
          <Row label="Daily goal" testId="settings-goal">
            <div role="group" aria-label="Minutes a day" style={css({ display: 'flex', background: 'rgba(255,255,255,0.6)', borderRadius: 999, padding: 4 })}>
              {GOALS.map((m) => (
                <button key={m} type="button" className="b" data-testid={`settings-goal-${m}`} aria-pressed={goal === m ? 'true' : 'false'} onClick={() => void sendAction({ type: 'onboarding', answers: { goalMin: m } }, language)} style={css({ minWidth: 40, height: 36, padding: '0 6px', borderRadius: 999, border: 'none', fontFamily: FONT.body, fontSize: 15, fontWeight: 600, cursor: 'pointer', ...(goal === m ? { background: COLOR.ink, color: COLOR.white } : { background: 'transparent', color: COLOR.ink }) })}>
                  {m}
                </button>
              ))}
            </div>
          </Row>
          <Row label={`${info.name} in captions`} sub="How many words switch" testId="settings-mix">
            <button type="button" className="b" aria-label="Fewer words" data-testid="settings-mix-less" disabled={stepIndex === 0} onClick={() => nudgePace(-1)} style={css({ width: 36, height: 36, borderRadius: '50%', border: `2px solid ${COLOR.ink}`, background: 'transparent', cursor: stepIndex === 0 ? 'default' : 'pointer', opacity: stepIndex === 0 ? 0.35 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 })}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" stroke={COLOR.ink} stroke-width="2" stroke-linecap="round" /></svg>
            </button>
            <span data-testid="settings-mix-value" style={css({ minWidth: 44, textAlign: 'center', fontFamily: FONT.display, fontSize: 20, fontWeight: 700 })}>{mix}%</span>
            <button type="button" className="b" aria-label="More words" data-testid="settings-mix-more" disabled={stepIndex === PACE_STEPS.length - 1} onClick={() => nudgePace(1)} style={css({ width: 36, height: 36, borderRadius: '50%', border: 'none', background: COLOR.ink, cursor: stepIndex === PACE_STEPS.length - 1 ? 'default' : 'pointer', opacity: stepIndex === PACE_STEPS.length - 1 ? 0.35 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 })}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v8M2 6h8" stroke={COLOR.white} stroke-width="2" stroke-linecap="round" /></svg>
            </button>
          </Row>
          <Row label="Adjust it for me" sub="Goes up as you know more words" last>
            <Switch on={prefs.autoMix} onChange={(autoMix) => change({ autoMix })} label="Adjust it for me" testId="settings-auto" />
          </Row>
        </div>

        <div style={card(COLOR.pink)} data-testid="settings-captions">
          <h2 style={heading}>Captions</h2>
          <Row label="Pause on a word" sub="While its card is open">
            <Switch on={prefs.pauseOnHover} onChange={(pauseOnHover) => change({ pauseOnHover })} label="Pause on a word" testId="settings-pause" />
          </Row>
          <Row label="Tint new words" sub={`${info.name} words stand out in colour`} last>
            <Switch on={prefs.tint} onChange={(tint) => change({ tint })} label="Tint new words" testId="settings-tint" />
          </Row>
        </div>

        <div style={card(COLOR.leaf)} data-testid="settings-watch">
          <h2 style={heading}>Where you watch</h2>
          {SERVICES.map((id, i) => {
            return (
              <Row key={id} label={SERVICE_INFO[id].name} sub={id === 'netflix' ? 'Ready to go' : id === 'youtube' ? 'Beta, some videos' : 'Needs English subtitles'} last={i === SERVICES.length - 1}>
                <Switch on={services.includes(id)} onChange={() => toggleService(id)} label={SERVICE_INFO[id].name} testId={`settings-service-${id}`} disabled={services.length === 1 && services.includes(id)} />
              </Row>
            );
          })}
        </div>

        <div style={card(COLOR.white)} data-testid="settings-help">
          <h2 style={heading}>Help and about</h2>
          <Row label="How it works" onClick={onHow} testId="settings-how"><Chevron /></Row>
          <Row label="Terms and conditions" onClick={() => open('/terms')} testId="settings-terms"><Chevron /></Row>
          <Row label="Privacy policy" onClick={() => open('/privacy')} testId="settings-privacy"><Chevron /></Row>
          <Row label="What we send" sub="Subtitle lines, to translate them" onClick={() => open('/privacy')} testId="settings-send"><Chevron /></Row>
          <Row label="Version" last><span data-testid="settings-version" style={css({ fontSize: 14, opacity: 0.8 })}>{version}</span></Row>
        </div>

        <div style={card(COLOR.white)} data-testid="settings-data">
          <h2 style={heading}>Your data</h2>
          {accountsOn && account && <Row label="Sign out" onClick={onSignOut} testId="settings-signout"><Chevron /></Row>}
          <Row label="Delete my data and start over" sub="Your streak, words and level on this computer" onClick={() => setConfirming(true)} testId="settings-delete" last><Chevron /></Row>
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-labelledby="delete-title" data-testid="delete-confirm" style={css({ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(18,18,18,0.55)' })}>
          <div style={css({ background: COLOR.cream, border: `2px solid ${COLOR.ink}`, borderRadius: 30, padding: '22px 20px 16px', margin: '0 16px' })}>
            <h2 id="delete-title" style={css({ margin: 0, textAlign: 'center', fontFamily: FONT.display, fontSize: 24, fontWeight: 700, letterSpacing: '-0.7px' })}>Delete everything?</h2>
            <p style={css({ margin: '8px 0 0', textAlign: 'center', fontSize: 14, lineHeight: 1.45 })}>Your levels, words and streak on this computer will be gone, and setup starts again. This can't be undone.</p>
            <button type="button" className="b bk" data-testid="delete-yes" onClick={onDelete} style={css({ marginTop: 16, width: '100%', height: 52, borderRadius: 999, border: 'none', background: COLOR.coral, color: COLOR.ink, fontFamily: FONT.body, fontSize: 15, fontWeight: 700, cursor: 'pointer' })}>Delete and start over</button>
            <button type="button" className="b" data-testid="delete-no" onClick={() => setConfirming(false)} style={css({ marginTop: 6, width: '100%', minHeight: 44, borderRadius: 999, border: 'none', background: 'transparent', color: COLOR.ink, fontFamily: FONT.body, fontSize: 14, fontWeight: 600, cursor: 'pointer' })}>Keep everything</button>
          </div>
        </div>
      )}
    </section>
  );
}

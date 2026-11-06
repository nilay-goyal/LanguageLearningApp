// The first-run page of the tester build: what is collected, the invite code, and a starting level.
// Plain on purpose. The real onboarding is designed in Phase 4.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import type { TelemetryEvent } from '../../../shared/protocol';
import { PAGE_CSS } from '../../src/pages/style';
import { CONSENT_VERSION, EVENTS_MESSAGE, INVITE_KEY, SETUP_KEY, USAGE_KEY, VERIFY_MESSAGE } from '../../src/settings';
import { inviteLooksValid, normaliseInvite, START_LEVELS } from '../../src/study/setup';
import { newUsage } from '../../src/study/usage';

type Step = 'consent' | 'code' | 'level';
const STEPS: Step[] = ['consent', 'code', 'level'];

function Consent({ onNext }: { onNext(): void }) {
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  return (
    <>
      <h1>Before you start</h1>
      <p>Thank you for testing. This extension swaps some of the English subtitles on Netflix for French, a little at a time. Here is what the study collects, in plain words.</p>
      <h2>What we record</h2>
      <ul>
        <li>How long you watch each day, and how much French was shown at each size (single words, phrases, whole lines).</li>
        <li>When you hold E to see the English, and when you pause or step back just after French appears.</li>
        <li>Your answers to the short questions after an episode, and your answers in the recall checks.</li>
        <li>Anything you report with the R key: the French, and the English line it replaced.</li>
        <li>Errors and timing problems, such as a line arriving late.</li>
      </ul>
      <h2>What we never record</h2>
      <ul>
        <li>Your name, email, or any account details.</li>
        <li>Which shows you watch. No titles and no video IDs.</li>
        <li>The subtitles themselves, apart from the single line you report.</li>
      </ul>
      <h2>Who sees it</h2>
      <p>Only the person running the study. Results are looked at in aggregate. Your invite code is linked to your results, and only the person who gave you the code knows who you are.</p>
      <h2>Your choices</h2>
      <p>You can delete everything stored about you at any time from the extension's panel. You can stop whenever you like.</p>
      <h2>Netflix</h2>
      <p>You use your own Netflix account, so Netflix's terms still apply to you. This extension is not made by or connected to Netflix.</p>
      <p class="muted">Translations are made by an AI service, so some French will be wrong. That's what the R key is for.</p>
      <div class="rule" />
      <label class="check"><input type="checkbox" data-testid="adult" checked={adult} onChange={(e) => setAdult(e.currentTarget.checked)} /><span>I am 18 or older.</span></label>
      <label class="check"><input type="checkbox" data-testid="agree" checked={agree} onChange={(e) => setAgree(e.currentTarget.checked)} /><span>I have read this and I agree to take part.</span></label>
      <div class="actions"><button class="primary" data-testid="consent-next" disabled={!adult || !agree} onClick={onNext}>Continue</button></div>
    </>
  );
}

function Code({ code, setCode, onBack, onNext }: { code: string; setCode(v: string): void; onBack(): void; onNext(): void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const check = async () => {
    setBusy(true);
    setError('');
    const reply = (await browser.runtime.sendMessage({ type: VERIFY_MESSAGE, code }).catch(() => null)) as { ok: boolean; status: number } | null;
    setBusy(false);
    if (reply?.ok) return onNext();
    if (!reply || reply.status === 0) setError("Couldn't reach the service. Check your connection and try again.");
    else setError("That code wasn't accepted. Check it and try again, or ask whoever sent it.");
  };
  return (
    <>
      <h1>Your invite code</h1>
      <p>Type the code you were sent. It stays on this computer and is what ties your results to you without a name.</p>
      <input
        type="text" data-testid="code" autocomplete="off" spellcheck={false} value={code} placeholder="Invite code"
        onInput={(e) => setCode(normaliseInvite(e.currentTarget.value))}
        onKeyDown={(e) => { if (e.key === 'Enter' && inviteLooksValid(code) && !busy) void check(); }}
      />
      {error && <div class="error" data-testid="code-error">{error}</div>}
      <div class="actions">
        <button class="quiet" onClick={onBack}>Back</button>
        <button class="primary" data-testid="code-next" disabled={!inviteLooksValid(code) || busy} onClick={() => void check()}>{busy ? 'Checking...' : 'Continue'}</button>
      </div>
    </>
  );
}

function Level({ onBack, onDone }: { onBack(): void; onDone(hour: number): void }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <>
      <h1>How much French do you know?</h1>
      <p>This only sets where you start, so the first lines aren't too easy or too hard. Pick the closest.</p>
      <div class="choices">
        {START_LEVELS.map((level) => (
          <button key={level.hour} class={`choice${picked === level.hour ? ' on' : ''}`} data-testid={`level-${level.hour}`} onClick={() => setPicked(level.hour)}>
            <strong>{level.label}</strong><br /><small>{level.hint}</small>
          </button>
        ))}
      </div>
      <div class="actions">
        <button class="quiet" onClick={onBack}>Back</button>
        <button class="primary" data-testid="level-next" disabled={picked === null} onClick={() => picked !== null && onDone(picked)}>Finish</button>
      </div>
    </>
  );
}

function Welcome() {
  const [step, setStep] = useState<Step>('consent');
  const [code, setCode] = useState('');
  const index = STEPS.indexOf(step);

  const finish = async (startHour: number) => {
    const now = Date.now();
    const stored = await browser.storage.local.get(USAGE_KEY);
    await browser.storage.local.set({
      [INVITE_KEY]: code,
      [SETUP_KEY]: { consentedAt: now, startHour },
      ...(stored[USAGE_KEY] ? {} : { [USAGE_KEY]: newUsage(now) }),
    });
    const consent: TelemetryEvent = { kind: 'consent', version: CONSENT_VERSION };
    await browser.runtime.sendMessage({ type: EVENTS_MESSAGE, events: [{ at: now, event: consent }] }).catch(() => undefined);
    // Next, the five-minute word check that measures what you knew on day zero.
    location.href = browser.runtime.getURL('/check.html') + '?phase=baseline0';
  };

  return (
    <main>
      <style>{PAGE_CSS}</style>
      <div class="progress"><div style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} /></div>
      {step === 'consent' && <Consent onNext={() => setStep('code')} />}
      {step === 'code' && <Code code={code} setCode={setCode} onBack={() => setStep('consent')} onNext={() => setStep('level')} />}
      {step === 'level' && <Level onBack={() => setStep('code')} onDone={(hour) => void finish(hour)} />}
    </main>
  );
}

render(<Welcome />, document.getElementById('app')!);

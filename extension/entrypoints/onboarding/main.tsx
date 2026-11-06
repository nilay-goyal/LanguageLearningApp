// The first-run tab of the product build: five cards, one question each, centred on a cream page.
// Each answer is saved as you go, so closing the tab part-way keeps what you picked.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { GoalCard, HookCard, LanguageCard, LevelCard, PathCard } from '../../src/onboarding/cards';
import { DEFAULT_GOAL_MIN, loadProgress, sendAction } from '../../src/progress';
import { LEVEL_START_HOURS } from '../../src/onboarding/projection';
import { COLOR, PAGE_FONT_CSS } from '../../src/ui';

const css = `${PAGE_FONT_CSS}
html, body { margin: 0; min-height: 100%; background: ${COLOR.cream}; }
body { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
button { font: inherit; }
button:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
`;

function Onboarding() {
  const [step, setStep] = useState(0);
  const [levelId, setLevelId] = useState('few');
  const [minutes, setMinutes] = useState(DEFAULT_GOAL_MIN);
  const [nudge, setNudge] = useState(true);
  const [now] = useState(() => Date.now());

  // Picks up earlier answers if the tab was closed part-way.
  useEffect(() => {
    void loadProgress().then((p) => {
      if (!p.onboarding) return;
      setLevelId(p.onboarding.levelId === 'none' && !p.onboarding.done ? 'few' : p.onboarding.levelId);
      setMinutes(p.onboarding.goalMin);
      setNudge(p.onboarding.nudge);
    });
  }, []);

  const go = (to: number) => setStep(Math.max(0, Math.min(4, to)));

  const finish = async () => {
    await sendAction({ type: 'onboarding', answers: { done: true } });
    // The last card hands over to the popup. Chrome may refuse to open it from here, which is fine.
    try {
      await browser.action.openPopup();
    } catch {
      // The toolbar icon still opens it.
    }
    window.close();
  };

  return (
    <>
      <style>{css}</style>
      <main>
        {step === 0 && <HookCard onNext={() => go(1)} />}
        {step === 1 && (
          <LanguageCard
            onBack={() => go(0)}
            onNext={() => {
              void sendAction({ type: 'onboarding', answers: { language: 'fr' } });
              go(2);
            }}
            onInterest={(code) => void sendAction({ type: 'interest', language: code })}
          />
        )}
        {step === 2 && (
          <LevelCard
            picked={levelId}
            onPick={setLevelId}
            onBack={() => go(1)}
            onNext={() => {
              void sendAction({ type: 'onboarding', answers: { levelId, startHour: LEVEL_START_HOURS[levelId] ?? 0 } });
              go(3);
            }}
          />
        )}
        {step === 3 && (
          <GoalCard
            minutes={minutes}
            nudge={nudge}
            onMinutes={setMinutes}
            onNudge={setNudge}
            onBack={() => go(2)}
            onNext={() => {
              void sendAction({ type: 'onboarding', answers: { goalMin: minutes, nudge } });
              go(4);
            }}
          />
        )}
        {step === 4 && <PathCard levelId={levelId} minutes={minutes} now={now} onBack={() => go(3)} onFinish={() => void finish()} />}
      </main>
    </>
  );
}

render(<Onboarding />, document.getElementById('app')!);

// The first-run tab of the product build: six cards (seven with the sign-up card, which is switched off until
// accounts exist), one question each, centred on a cream page. Each answer is saved as you go, with how far
// you got, so closing the tab part-way keeps what you picked and "Finish setting up" can reopen it at the next
// card (#step=N). Answers belong to the language chosen on the second card, and that language becomes the
// one being learned.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { saveAccount, signInStandIn } from '../../src/account';
import { ACCOUNTS_ENABLED } from '../../src/config';
import { ACTIVE_LANGUAGE_KEY, DEFAULT_LANGUAGE, LANGUAGE_INFO, type Language } from '../../src/languages';
import { GoalCard, HookCard, LanguageCard, LevelCard, PathCard, ServicesCard, SignUpCard } from '../../src/onboarding/cards';
import { LEVEL_START_HOURS } from '../../src/onboarding/projection';
import type { ServiceId } from '../../src/platforms/types';
import { DEFAULT_GOAL_MIN, DEFAULT_SERVICES, loadActiveLanguage, loadProgress, sendAction } from '../../src/progress';
import type { Onboarding as OnboardingAnswers } from '../../src/progress/types';
import { COLOR, PAGE_FONT_CSS } from '../../src/ui';

const css = `${PAGE_FONT_CSS}
html, body { margin: 0; min-height: 100%; background: ${COLOR.cream}; }
body { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
button { font: inherit; }
button:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
`;

/** The last card: the sign-up card exists only when accounts do. */
const LAST = ACCOUNTS_ENABLED ? 7 : 6;

/** The card asked for in the address (#step=3), or the first. */
function cardFromAddress(): number {
  const n = Number(/step=(\d)/.exec(location.hash)?.[1]);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, LAST) : 1;
}

function Onboarding() {
  const [card, setCard] = useState(cardFromAddress);
  const [language, setLanguage] = useState<Language>(DEFAULT_LANGUAGE);
  const [services, setServices] = useState<ServiceId[]>(DEFAULT_SERVICES);
  const [levelId, setLevelId] = useState('few');
  const [minutes, setMinutes] = useState(DEFAULT_GOAL_MIN);
  const [nudge, setNudge] = useState(true);
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [now] = useState(() => Date.now());

  // Picks up earlier answers if the tab was closed part-way, for the language being learned.
  useEffect(() => {
    void loadActiveLanguage().then((active) => {
      setLanguage(active);
      void loadProgress(active).then((p) => {
        if (!p.onboarding) return;
        setLevelId(p.onboarding.levelId === 'none' && !p.onboarding.done ? 'few' : p.onboarding.levelId);
        setMinutes(p.onboarding.goalMin);
        setNudge(p.onboarding.nudge);
        setServices(p.onboarding.services);
      });
    });
  }, []);

  const go = (to: number) => setCard(Math.max(1, Math.min(LAST, to)));
  const save = (answers: Partial<OnboardingAnswers>, lang: Language = language) => sendAction({ type: 'onboarding', answers }, lang);

  const finish = async () => {
    await save({ done: true });
    // The last card hands over to the popup. Chrome may refuse to open it from here, which is fine.
    try {
      await browser.action.openPopup();
    } catch {
      // The toolbar icon still opens it.
    }
    window.close();
  };

  const toggleService = (id: ServiceId) => setServices((current) => (current.includes(id) ? current.filter((s) => s !== id) : [...current, id]));

  return (
    <>
      <style>{css}</style>
      <main>
        {card === 1 && (
          // The hook asks nothing and no language is chosen yet, so nothing is saved here.
          <HookCard onNext={() => go(2)} />
        )}
        {card === 2 && (
          <LanguageCard
            picked={language}
            onPick={setLanguage}
            onBack={() => go(1)}
            onNext={() => {
              // The answers go to this language's record, and this language becomes the one being learned.
              void (async () => {
                await save({ language, step: 2 });
                await browser.storage.local.set({ [ACTIVE_LANGUAGE_KEY]: language });
              })();
              go(3);
            }}
            onInterest={(code) => void sendAction({ type: 'interest', language: code }, language)}
          />
        )}
        {card === 3 && (
          <ServicesCard
            picked={services}
            onToggle={toggleService}
            onBack={() => go(2)}
            onNext={() => {
              void save({ services, step: 3 });
              go(4);
            }}
          />
        )}
        {card === 4 && (
          <LevelCard
            language={language}
            picked={levelId}
            onPick={setLevelId}
            onBack={() => go(3)}
            onNext={() => {
              void save({ levelId, startHour: LEVEL_START_HOURS[levelId] ?? 0, step: 4 });
              go(5);
            }}
          />
        )}
        {card === 5 && (
          <GoalCard
            minutes={minutes}
            nudge={nudge}
            onMinutes={setMinutes}
            onNudge={setNudge}
            onBack={() => go(4)}
            onNext={() => {
              void save({ goalMin: minutes, nudge, step: 5 });
              go(6);
            }}
          />
        )}
        {card === 6 && (
          <PathCard
            language={language}
            levelId={levelId}
            minutes={minutes}
            now={now}
            onBack={() => go(5)}
            onNext={() => {
              void save({ step: 6 });
              if (ACCOUNTS_ENABLED) go(7);
              else void finish();
            }}
          />
        )}
        {card === 7 && ACCOUNTS_ENABLED && (
          <SignUpCard
            languageName={LANGUAGE_INFO[language].name}
            minutes={minutes}
            mode={mode}
            onMode={setMode}
            // A stand-in until real Google sign-in exists: it makes an account on this computer.
            onContinue={(method) =>
              void (async () => {
                await saveAccount(signInStandIn(method, Date.now()));
                await finish();
              })()
            }
          />
        )}
      </main>
    </>
  );
}

render(<Onboarding />, document.getElementById('app')!);

// The onboarding flow: six cards (seven with the sign-up card, which only builds with accounts on), one question
// each. It runs inside the toolbar popup, the first time someone clicks the icon. Each answer is saved as you go, with
// how far you got, so closing the popup part-way keeps what you picked and "Finish setting up" can pick it up at the
// next card. Answers belong to the language chosen on the second card, and that language becomes the one being learned.
import { useEffect, useState } from 'preact/hooks';
import { saveAccount, signInStandIn } from '../account';
import { ACCOUNTS_ENABLED } from '../config';
import { ACTIVE_LANGUAGE_KEY, DEFAULT_LANGUAGE, LANGUAGE_INFO, type Language } from '../languages';
import type { ServiceId } from '../platforms/types';
import { DEFAULT_GOAL_MIN, DEFAULT_SERVICES, loadActiveLanguage, loadProgress, sendAction } from '../progress';
import type { Onboarding as OnboardingAnswers } from '../progress/types';
import { COLOR } from '../ui';
import { GoalCard, HookCard, LanguageCard, LevelCard, PathCard, ServicesCard, SignUpCard } from './cards';
import { LEVEL_START_HOURS } from './projection';

/** The last card: the sign-up card exists only when accounts do. */
export const LAST_CARD = ACCOUNTS_ENABLED ? 7 : 6;

export interface OnboardingFlowProps {
  /** The card to start on (1 to the last). */
  startAt?: number;
  /** Everything is answered and saved. */
  onFinished: () => void;
}

export function OnboardingFlow({ startAt = 1, onFinished }: OnboardingFlowProps) {
  const [card, setCard] = useState(() => Math.max(1, Math.min(LAST_CARD, startAt)));
  const [language, setLanguage] = useState<Language>(DEFAULT_LANGUAGE);
  const [services, setServices] = useState<ServiceId[]>(DEFAULT_SERVICES);
  const [levelId, setLevelId] = useState('few');
  const [minutes, setMinutes] = useState(DEFAULT_GOAL_MIN);
  const [nudge, setNudge] = useState(true);
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [now] = useState(() => Date.now());

  // The page behind the cards is cream, so the rounded corners don't show another colour.
  useEffect(() => {
    document.body.style.background = COLOR.cream;
  }, []);

  // Picks up earlier answers if it was closed part-way, for the language being learned.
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

  const go = (to: number) => setCard(Math.max(1, Math.min(LAST_CARD, to)));
  const save = (answers: Partial<OnboardingAnswers>, lang: Language = language) => sendAction({ type: 'onboarding', answers }, lang);

  const finish = async () => {
    await save({ done: true });
    onFinished();
  };

  const toggleService = (id: ServiceId) => setServices((current) => (current.includes(id) ? current.filter((s) => s !== id) : [...current, id]));

  return (
    <main style={{ width: 360, height: 600 }}>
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
  );
}

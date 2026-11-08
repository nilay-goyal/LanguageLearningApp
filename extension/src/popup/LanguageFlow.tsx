// Changing language from the popup: the switcher, "Switch to Spanish?", the level card for a language that is
// new to them, and (with accounts, Phase 6) the Pro sheet and "Add a language". It opens over Home from the
// language chip and closes itself when a language has been chosen. Switching keeps the old language's level,
// words and flower: each language has its own record, so nothing is deleted.
import { useEffect, useState } from 'preact/hooks';
import { ACCOUNTS_ENABLED, PLAN } from '../config';
import { ACTIVE_LANGUAGE_KEY, LANGUAGE_INFO, LANGUAGES as CODES, type Language } from '../languages';
import { LevelCard } from '../onboarding/cards';
import { LEVEL_START_HOURS } from '../onboarding/projection';
import { DEFAULT_GOAL_MIN, DEFAULT_SERVICES, isStarted, knownNow, languageSummary, loadProgress, type Progress, sendAction } from '../progress';
import { AddLanguage, ProSheet } from './ProSheet';
import { type LanguageRow, LanguageSwitcher, SwitchDialog } from './Languages';

type View = 'switcher' | 'switch' | 'pro' | 'add' | 'level';

export function LanguageFlow({ language, progress, onClose }: { language: Language; progress: Progress; onClose: () => void }) {
  const [view, setView] = useState<View>('switcher');
  const [records, setRecords] = useState<Partial<Record<Language, Progress>>>({});
  const other = CODES.find((l) => l !== language) ?? language;
  const [target, setTarget] = useState<Language>(other);
  const [levelId, setLevelId] = useState('few');
  const [cameFrom, setCameFrom] = useState<'switch' | 'add'>('switch');

  useEffect(() => {
    void Promise.all(CODES.map(async (l) => [l, await loadProgress(l)] as const)).then((all) => setRecords(Object.fromEntries(all)));
  }, []);

  /** This language's record: the live one for the language being learned. */
  const recordOf = (l: Language): Progress | undefined => (l === language ? progress : records[l]);
  const started = (l: Language) => l === language || (recordOf(l) !== undefined && isStarted(recordOf(l)!));

  const activate = async (l: Language) => {
    await browser.storage.local.set({ [ACTIVE_LANGUAGE_KEY]: l });
    onClose();
  };

  /** A language they already set up just comes back; a new one needs its level first. */
  const go = (l: Language, from: 'switch' | 'add') => {
    setTarget(l);
    setCameFrom(from);
    if (started(l)) void activate(l);
    else setView('level');
  };

  const finishNewLanguage = async () => {
    const mine = progress.onboarding;
    // The goal, nudges and services carry over: only the level is new. The record starts with its own flower.
    await sendAction(
      { type: 'onboarding', answers: { language: target, levelId, startHour: LEVEL_START_HOURS[levelId] ?? 0, goalMin: mine?.goalMin ?? DEFAULT_GOAL_MIN, nudge: mine?.nudge ?? true, services: mine?.services ?? DEFAULT_SERVICES, step: 7, done: true } },
      target,
    );
    // The "How it works" pop-up was for their first language.
    await sendAction({ type: 'seenHowItWorks' }, target);
    await activate(target);
  };

  const rows: LanguageRow[] = CODES.filter(started).map((l) => {
    const info = LANGUAGE_INFO[l];
    const rec = recordOf(l);
    return { code: l, short: info.short, name: info.name, meta: rec ? languageSummary(rec).text : '', color: info.color, active: l === language };
  });
  const free = PLAN === 'free';
  const switchTarget = CODES.find((l) => l !== language);

  if (view === 'level') {
    return (
      <div style={{ position: 'absolute', inset: '0' }}>
        <LevelCard
          language={target}
          picked={levelId}
          onPick={setLevelId}
          bar={{ step: 2, total: 2 }}
          cta={`Start ${LANGUAGE_INFO[target].name}`}
          onBack={() => setView(cameFrom === 'add' ? 'add' : 'switch')}
          onNext={() => void finishNewLanguage()}
        />
      </div>
    );
  }
  if (view === 'add' && ACCOUNTS_ENABLED) {
    return (
      <AddLanguage
        learning={CODES.filter(started)}
        picked={target}
        onPick={(code) => setTarget(code as Language)}
        onBack={() => setView('switcher')}
        onNext={() => go(target, 'add')}
      />
    );
  }

  const fromRow = { name: LANGUAGE_INFO[language].name, short: LANGUAGE_INFO[language].short, color: LANGUAGE_INFO[language].color, words: knownNow(progress) };
  return (
    <>
      <LanguageSwitcher
        rows={rows}
        accounts={ACCOUNTS_ENABLED}
        free={free}
        canSwitch={switchTarget !== undefined}
        onPick={(code) => (code === language ? undefined : void activate(code))}
        onDone={onClose}
        onAdd={() => {
          if (free) setView('pro');
          else {
            setTarget(switchTarget ?? language);
            setView('add');
          }
        }}
        onSwitch={() => {
          if (switchTarget) setTarget(switchTarget);
          setView('switch');
        }}
      />
      {view === 'switch' && (
        <SwitchDialog
          from={fromRow}
          to={{ name: LANGUAGE_INFO[target].name, short: LANGUAGE_INFO[target].short, color: LANGUAGE_INFO[target].color }}
          accounts={ACCOUNTS_ENABLED}
          onSwitch={() => go(target, 'switch')}
          onPro={() => setView('pro')}
          onCancel={() => setView('switcher')}
        />
      )}
      {view === 'pro' && ACCOUNTS_ENABLED && (
        <ProSheet
          onClose={() => setView('switcher')}
          onStart={() => {
            setTarget(switchTarget ?? language);
            setView('add');
          }}
          onSwitch={() => setView('switch')}
        />
      )}
    </>
  );
}

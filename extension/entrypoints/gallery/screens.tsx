// Development only. Every screen from the V8 to V10 handoff, filled with demo data at its real size, so each can be
// set beside its design file. Open the gallery page with ?screens.
import { useState } from 'preact/hooks';
import { LANGUAGE_INFO, type Language } from '../../src/languages';
import { GoalCard, HookCard, LanguageCard, LevelCard, PathCard, ServicesCard, SignUpCard } from '../../src/onboarding/cards';
import { SubtitlePrompt } from '../../src/overlay/SubtitlePrompt';
import type { ServiceId } from '../../src/platforms/types';
import { DEFAULT_SERVICES, milestoneCopy, type Milestone as MilestoneKind, newProgress, setOnboarding } from '../../src/progress';
import { demoProgress } from '../../src/progress/demo';
import { Forecast } from '../../src/popup/Forecast';
import { FinishSetup } from '../../src/popup/FinishSetup';
import { Home } from '../../src/popup/Home';
import { Journey } from '../../src/popup/Journey';
import { type LanguageRow, LanguageSwitcher, SwitchDialog } from '../../src/popup/Languages';
import { Milestone } from '../../src/popup/Milestone';
import { AddLanguage, ProSheet } from '../../src/popup/ProSheet';
import { Settings } from '../../src/popup/Settings';
import { signInStandIn, startTrial } from '../../src/account';
import { WordList, type WordsView } from '../../src/popup/WordList';
import { COLOR, css, FONT, WavyNav } from '../../src/ui';

const NOW = Date.now();
const noop = () => undefined;

function Frame({ title, children, width = 360, height = 600 }: { title: string; children: preact.ComponentChildren; width?: number; height?: number }) {
  return (
    <div>
      <h2>{title}</h2>
      <div data-testid={`screen-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} style={css({ position: 'relative', width, height, borderRadius: 24, overflow: 'hidden', background: COLOR.cream })}>{children}</div>
    </div>
  );
}

/** Home underneath, as it is when a sheet or dialog opens over it. */
function OverHome({ children }: { children: preact.ComponentChildren }) {
  const p = demoProgress(NOW);
  return (
    <>
      <div aria-hidden="true" style={css({ position: 'absolute', inset: 0, pointerEvents: 'none' })}>
        <Home progress={p} languageName="French" serviceName="Netflix" now={NOW} enabled onToggle={noop} onSettings={noop} onWardrobe={noop} onResume={noop} onLanguage={noop} />
        <WavyNav active="home" onSelect={noop} questsLeft={2} />
      </div>
      {children}
    </>
  );
}

const ROWS: LanguageRow[] = [
  { code: 'fr', short: 'FR', name: 'French', meta: 'Lvl 11 · Sprout · 342 words', color: LANGUAGE_INFO.fr.color, active: true },
  { code: 'es', short: 'ES', name: 'Spanish', meta: 'Lvl 3 · Seed · 31 words', color: LANGUAGE_INFO.es.color, active: false },
];

export function Screens() {
  const [language, setLanguage] = useState<Language>('fr');
  const [services, setServices] = useState<ServiceId[]>(DEFAULT_SERVICES);
  const [level, setLevel] = useState('few');
  const [minutes, setMinutes] = useState(20);
  const [nudge, setNudge] = useState(true);
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [add, setAdd] = useState('es');
  const [view, setView] = useState<WordsView>('list');
  const demo = demoProgress(NOW);
  const half = setOnboarding(newProgress(NOW), { language: 'fr', step: 3 }, NOW);
  const kinds: [string, MilestoneKind][] = [
    ['100 words', { kind: 'words100' }],
    ['7-day streak', { kind: 'streak7' }],
    ['Level up (Bloom)', { kind: 'level', level: 40, stage: 'bloom' }],
    ['Level up (a level)', { kind: 'level', level: 13 }],
  ];

  return (
    <div class="row">
      <Frame title="Onboarding 1 Hook"><HookCard onNext={noop} /></Frame>
      <Frame title="Onboarding 2 Language"><LanguageCard picked={language} onPick={setLanguage} onBack={noop} onNext={noop} onInterest={noop} /></Frame>
      <Frame title="Onboarding 3 Services"><ServicesCard picked={services} onToggle={(id) => setServices((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Onboarding 4 Level"><LevelCard language={language} picked={level} onPick={setLevel} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Onboarding 5 Goal"><GoalCard minutes={minutes} nudge={nudge} onMinutes={setMinutes} onNudge={setNudge} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Onboarding 6 Path"><PathCard language={language} levelId={level} minutes={minutes} now={NOW} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Sign up (off until accounts)"><SignUpCard languageName={LANGUAGE_INFO[language].name} minutes={minutes} mode={mode} onMode={setMode} onContinue={noop} /></Frame>
      <Frame title="Settings"><Settings progress={demo} language="fr" accountsOn account={signInStandIn('google', NOW)} now={NOW} version="0.7.0" onBack={noop} onLanguage={noop} onHow={noop} onGetPro={noop} onLeavePro={noop} onSignOut={noop} onDelete={noop} /></Frame>
      <Frame title="Settings (Pro, in the free week)"><Settings progress={demo} language="fr" accountsOn account={startTrial(signInStandIn('google', NOW), NOW)} now={NOW} version="0.7.0" onBack={noop} onLanguage={noop} onHow={noop} onGetPro={noop} onLeavePro={noop} onSignOut={noop} onDelete={noop} /></Frame>
      <Frame title="Finish setting up"><FinishSetup progress={half} accounts={false} onFinish={noop} /></Frame>
      <Frame title="Language switcher (free)"><OverHome><LanguageSwitcher rows={ROWS.slice(0, 1)} accounts={false} free canSwitch onPick={noop} onDone={noop} onAdd={noop} onSwitch={noop} /></OverHome></Frame>
      <Frame title="Language switcher (Pro plan)"><OverHome><LanguageSwitcher rows={ROWS} accounts free={false} canSwitch onPick={noop} onDone={noop} onAdd={noop} onSwitch={noop} /></OverHome></Frame>
      <Frame title="Switch to Spanish"><OverHome><SwitchDialog from={{ name: 'French', short: 'FR', color: LANGUAGE_INFO.fr.color, words: 342 }} to={{ name: 'Spanish', short: 'ES', color: LANGUAGE_INFO.es.color }} accounts={false} onSwitch={noop} onPro={noop} onCancel={noop} /></OverHome></Frame>
      <Frame title="Pro sheet (off until accounts)"><OverHome><ProSheet onClose={noop} onStart={noop} onSwitch={noop} /></OverHome></Frame>
      <Frame title="Add a language (off until accounts)"><AddLanguage learning={['fr']} picked={add} onPick={setAdd} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Level card in Spanish"><LevelCard language="es" picked={level} onPick={setLevel} bar={{ step: 2, total: 2 }} cta="Start Spanish" onBack={noop} onNext={noop} /></Frame>
      <Frame title="Journey level map"><Journey progress={demo} now={NOW} languageName="French" resumeLabel="Resume your episode" onResume={noop} onForecast={noop} /><WavyNav active="journey" onSelect={noop} questsLeft={2} /></Frame>
      <Frame title="Forecast"><Forecast progress={demo} now={NOW} onBack={noop} /><WavyNav active="journey" onSelect={noop} questsLeft={2} /></Frame>
      <Frame title="Word list"><WordList progress={demo} now={NOW} language="fr" view={view} onView={setView} /><WavyNav active="words" onSelect={noop} questsLeft={2} /></Frame>
      {kinds.map(([title, m]) => (
        <Frame key={title} title={`Milestone: ${title}`}><Milestone copy={milestoneCopy(m, 'French')} onClose={noop} /></Frame>
      ))}
      {(['Prime Video', 'Crave'] as const).map((service) => (
        <Frame key={service} title={`Turn on English subtitles: ${service}`} width={760} height={460}>
          <div style={css({ position: 'absolute', inset: 0, background: '#1E2228', fontFamily: FONT.body })}>
            <SubtitlePrompt service={service} onOn={noop} onLater={noop} />
          </div>
        </Frame>
      ))}
    </div>
  );
}

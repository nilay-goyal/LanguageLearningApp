// Development only. Every screen from the V8 to V10 handoff, filled with demo data at its real size, so each can be
// set beside its design file. Open the gallery page with ?screens.
import { useState } from 'preact/hooks';
import { LANGUAGE_INFO, type Language } from '../../src/languages';
import { GoalCard, HookCard, LanguageCard, LevelCard, ServicesCard } from '../../src/onboarding/cards';
import { Caption, CAPTION_CSS, DEFAULT_CAPTION_STYLE } from '../../src/overlay/Caption';
import { EndCard } from '../../src/overlay/EndCard';
import { SubtitlePrompt } from '../../src/overlay/SubtitlePrompt';
import { HowItWorks } from '../../src/popup/HowItWorks';
import type { ServiceId } from '../../src/platforms/types';
import { DEFAULT_SERVICES, milestoneCopy, type Milestone as MilestoneKind, newProgress, setOnboarding } from '../../src/progress';
import { demoProgress } from '../../src/progress/demo';
import { FinishSetup } from '../../src/popup/FinishSetup';
import { Home } from '../../src/popup/Home';
import { Progress as ProgressTab } from '../../src/popup/Progress';
import { Words } from '../../src/popup/Words';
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
      <div data-testid={`screen-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} style={css({ position: 'relative', width, height, borderRadius: 0, overflow: 'hidden', background: COLOR.cream })}>{children}</div>
    </div>
  );
}

/** Home underneath, as it is when a sheet or dialog opens over it. */
function OverHome({ children }: { children: preact.ComponentChildren }) {
  const p = demoProgress(NOW);
  return (
    <>
      <div aria-hidden="true" style={css({ position: 'absolute', inset: 0, pointerEvents: 'none' })}>
        <Home progress={p} languageName="French" serviceName="Netflix" now={NOW} enabled fadingWords={3} onToggle={noop} onSettings={noop} onOpen={noop} onLanguage={noop} onReview={noop} />
        <WavyNav active="home" onSelect={noop} />
      </div>
      {children}
    </>
  );
}

const ROWS: LanguageRow[] = [
  { code: 'fr', short: 'FR', name: 'French', meta: 'Lvl 11 · 342 words', color: LANGUAGE_INFO.fr.color, active: true },
  { code: 'es', short: 'ES', name: 'Spanish', meta: 'Lvl 3 · 31 words', color: LANGUAGE_INFO.es.color, active: false },
];


const TRAIN = { french: 'raté', english: 'missed', line: 'I think we missed the last train.', tier: 1 as const, lemmas: ['rater'] };
const PHRASE = { french: 'le dernier train', english: 'the last train', line: 'I think we missed the last train.', tier: 2 as const, lemmas: ['dernier', 'train'] };

/** Captions with a hover card over a made-up scene: the picture used for the store listing. No real footage. */
function CaptionScene({ hover, tip }: { hover: boolean; tip: boolean }) {
  const blocks = [{ x: 0.5, y: 'bottom' as const, offset: 0.1, lines: [[{ text: 'I think we ' }, { text: 'raté', l2: true, unit: TRAIN }, { text: ' ' }, { text: 'le dernier train', l2: true, unit: PHRASE }, { text: '.' }]] }];
  const shape = (left: number, top: number, w: number, h: number, bg: string, radius = 0, border = '') => (
    <div style={css({ position: 'absolute', left, top, width: w, height: h, background: bg, borderRadius: radius, border })} />
  );
  return (
    <div style={css({ position: 'absolute', inset: 0, background: '#F2E6CC', overflow: 'hidden', transform: 'translateZ(0)' })}>
      {shape(0, 560, 1280, 240, '#B9845A')}
      {shape(150, 90, 260, 340, '#8FB8C9', 0, '14px solid #5B4636')}
      {shape(760, 250, 380, 210, '#C8553D', 40)}
      {shape(730, 400, 440, 120, '#A8432F', 30)}
      {shape(560, 380, 90, 90, '#FFE04A', 45)}
      <style>{CAPTION_CSS}</style>
      <Caption
        blocks={blocks}
        box={{ left: 0, top: 0, width: 1280, height: 800 }}
        style={DEFAULT_CAPTION_STYLE}
        product
        tip={tip ? 'hover' : null}
        hover={
          hover
            ? {
                state: { unit: TRAIN, anchor: { x: 600, top: 640, bottom: 690 }, lookup: { lemma: 'rater', pos: 'verb', gender: null, ipa: '/ʁa.te/', gloss: 'missed (the train, a chance)' }, saved: false, paused: true, language: 'fr', canSpeak: true },
                box: { width: 1280, height: 800 },
                mini: { streak: 12, minutes: 14, goal: 20, canEasier: true, canHarder: true },
                onSpeak: noop, onSave: noop, onKnow: noop, onEasier: noop, onHarder: noop, onReport: noop, onEnter: noop, onLeave: noop,
              }
            : null
        }
        onWord={noop}
        onWordLeave={noop}
      />
    </div>
  );
}

export function Screens() {
  const [language, setLanguage] = useState<Language>('fr');
  const [services, setServices] = useState<ServiceId[]>(DEFAULT_SERVICES);
  const [level, setLevel] = useState('few');
  const [minutes, setMinutes] = useState(20);
  const [nudge, setNudge] = useState(true);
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
      <Frame title="Onboarding 3 Services"><ServicesCard picked={services} onToggle={(id) => setServices((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} onBack={noop} onNext={noop} onInterest={noop} /></Frame>
      <Frame title="Onboarding 4 Level"><LevelCard language={language} picked={level} onPick={setLevel} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Onboarding 5 Goal"><GoalCard minutes={minutes} nudge={nudge} onMinutes={setMinutes} onNudge={setNudge} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Settings"><Settings progress={demo} language="fr" accountsOn account={signInStandIn('google', NOW)} now={NOW} version="1.0.0" onBack={noop} onLanguage={noop} onHow={noop} onGetPro={noop} onLeavePro={noop} onSignOut={noop} onDelete={noop} /></Frame>
      <Frame title="Settings (Pro, in the free week)"><Settings progress={demo} language="fr" accountsOn account={startTrial(signInStandIn('google', NOW), NOW)} now={NOW} version="1.0.0" onBack={noop} onLanguage={noop} onHow={noop} onGetPro={noop} onLeavePro={noop} onSignOut={noop} onDelete={noop} /></Frame>
      <Frame title="Finish setting up"><FinishSetup progress={half} onFinish={noop} /></Frame>
      <Frame title="Language switcher (free)"><OverHome><LanguageSwitcher rows={ROWS.slice(0, 1)} accounts={false} free canSwitch onPick={noop} onDone={noop} onAdd={noop} onSwitch={noop} /></OverHome></Frame>
      <Frame title="Language switcher (Pro plan)"><OverHome><LanguageSwitcher rows={ROWS} accounts free={false} canSwitch onPick={noop} onDone={noop} onAdd={noop} onSwitch={noop} /></OverHome></Frame>
      <Frame title="Switch to Spanish"><OverHome><SwitchDialog from={{ name: 'French', short: 'FR', color: LANGUAGE_INFO.fr.color, words: 342 }} to={{ name: 'Spanish', short: 'ES', color: LANGUAGE_INFO.es.color }} accounts={false} onSwitch={noop} onPro={noop} onCancel={noop} /></OverHome></Frame>
      <Frame title="Pro sheet (off until accounts)"><OverHome><ProSheet onClose={noop} onStart={noop} onSwitch={noop} /></OverHome></Frame>
      <Frame title="Add a language (off until accounts)"><AddLanguage learning={['fr']} picked={add} onPick={setAdd} onBack={noop} onNext={noop} /></Frame>
      <Frame title="Level card in Spanish"><LevelCard language="es" picked={level} onPick={setLevel} bar={{ step: 2, total: 2 }} cta="Start Spanish" onBack={noop} onNext={noop} /></Frame>
      <Frame title="Home"><Home progress={demo} languageName="French" serviceName="Netflix" now={NOW} enabled fadingWords={3} onToggle={noop} onSettings={noop} onOpen={noop} onLanguage={noop} onReview={noop} /><WavyNav active="home" onSelect={noop} /></Frame>
      <Frame title="Words"><Words progress={demo} now={NOW} onWater={noop} languageName="French" language="fr" /><WavyNav active="words" onSelect={noop} /></Frame>
      <Frame title="Progress"><ProgressTab progress={demo} languageName="French" now={NOW} onWords={noop} /><WavyNav active="progress" onSelect={noop} /></Frame>
      <Frame title="Word list"><WordList progress={demo} now={NOW} language="fr" view={view} onView={setView} /><WavyNav active="words" onSelect={noop} /></Frame>
      {kinds.map(([title, m]) => (
        <Frame key={title} title={`Milestone: ${title}`}><Milestone copy={milestoneCopy(m, 'French')} onClose={noop} /></Frame>
      ))}
      <Frame title="Captions with a tip" width={1280} height={800}><CaptionScene hover={false} tip /></Frame>
      <Frame title="Captions with the hover card" width={1280} height={800}><CaptionScene hover tip={false} /></Frame>
      <Frame title="How it works"><OverHome><HowItWorks language="fr" serviceNames="Netflix" firstService="Netflix" onOpen={noop} onClose={noop} /></OverHome></Frame>
      <Frame title="End card" width={760} height={460}>
        <div style={css({ position: 'absolute', inset: 0, background: '#1E2228', fontFamily: FONT.body })}>
          <EndCard language="fr" box={{ width: 760, height: 460 }} headline="Goal done!" minutes={24} streak={13} toGoal={0} understood={{ pct: 41, delta: 6 }} quiz={{ french: 'raté', answers: ['missed', 'ready', 'lived'], correct: 'missed' }} picked={null} feedback={null} rating="right" onPick={noop} onRate={noop} onClose={noop} />
        </div>
      </Frame>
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

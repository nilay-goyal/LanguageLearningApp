// The product popup: five tabs on one page, plus the "How it works" pop-up and the watering review.
// It only reads progress; every change is sent to the background script as an action.
import { useEffect, useState } from 'preact/hooks';
import { ENABLED_KEY, isEnabledValue } from '../settings';
import { type AccessoryId, type Progress, type QuestId, type SavedWord, sendAction, watchProgress, WATER_BATCH, wiltingWords } from '../progress';
import { COLOR, css, PAGE_FONT_CSS, type TabId, WavyNav } from '../ui';
import { Home } from './Home';
import { HowItWorks } from './HowItWorks';
import { Journey } from './Journey';
import { Quests } from './Quests';
import { Wardrobe } from './Wardrobe';
import { Words, WaterView } from './Words';
import { questsLeft } from '../progress';

const BACKGROUND: Record<TabId, string> = { home: COLOR.sun, words: COLOR.pink, journey: COLOR.cobalt, quests: COLOR.tangerine, wardrobe: COLOR.lilac };
const NETFLIX = 'https://www.netflix.com';

const pageCss = `${PAGE_FONT_CSS}
html, body { margin: 0; width: 360px; height: 600px; overflow: hidden; }
button { font: inherit; }
button:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
`;

export function ProductPopup() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [tab, setTab] = useState<TabId>('home');
  const [how, setHow] = useState(false);
  const [water, setWater] = useState<SavedWord[] | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => watchProgress(setProgress), []);
  useEffect(() => {
    void browser.storage.local.get(ENABLED_KEY).then((s) => setEnabled(isEnabledValue(s[ENABLED_KEY])));
    // Today's minutes and the "new quests in N h" line stay current while the popup is open.
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Corners outside the rounded card take the card's colour.
  const colour = water ? COLOR.lilac : BACKGROUND[tab];
  useEffect(() => {
    document.body.style.background = colour;
  }, [colour]);

  if (!progress) return <style>{pageCss}</style>;

  // The first time the popup opens after onboarding, the pop-up explains how it works.
  const firstOpen = !!progress.onboarding?.done && !progress.seen.howItWorks;
  const showHow = how || firstOpen;
  const closeHow = () => {
    setHow(false);
    if (!progress.seen.howItWorks) void sendAction({ type: 'seenHowItWorks' });
  };
  const open = (path?: string | null) => void browser.tabs.create({ url: path ? `${NETFLIX}${path}` : `${NETFLIX}/browse` });

  const toggle = () => {
    void browser.storage.local.set({ [ENABLED_KEY]: !enabled });
    setEnabled(!enabled);
  };

  const content = () => {
    if (water) {
      return (
        <WaterView
          words={water}
          onBack={() => setWater(null)}
          onDone={(results) => {
            void sendAction({ type: 'water', results });
            setWater(null);
            setTab('words');
          }}
        />
      );
    }
    switch (tab) {
      case 'home':
        return <Home progress={progress} now={now} enabled={enabled} onToggle={toggle} onHow={() => setHow(true)} onWardrobe={() => setTab('wardrobe')} onResume={() => open(progress.lastWatch)} />;
      case 'words':
        return <Words progress={progress} now={now} onWater={() => setWater(wiltingWords(progress, now).slice(0, WATER_BATCH))} />;
      case 'journey':
        return <Journey progress={progress} now={now} />;
      case 'quests':
        return <Quests progress={progress} now={now} onClaimQuest={(id: QuestId) => void sendAction({ type: 'claimQuest', id })} onClaimChallenge={() => void sendAction({ type: 'claimChallenge' })} />;
      case 'wardrobe':
        return <Wardrobe progress={progress} onBack={() => setTab('home')} onTap={async (id: AccessoryId) => (await sendAction({ type: 'tapItem', id })).message} />;
    }
  };

  return (
    <>
      <style>{pageCss}</style>
      <div style={css({ position: 'relative', width: 360, height: 600, borderRadius: 24, overflow: 'hidden' })}>
        {content()}
        {!water && <WavyNav active={tab} onSelect={setTab} questsLeft={questsLeft(progress)} />}
        {showHow && !water && <HowItWorks onOpenNetflix={() => { open(); closeHow(); }} onClose={closeHow} />}
      </div>
    </>
  );
}

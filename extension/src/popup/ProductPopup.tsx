// The product popup: five tabs on one page, plus the "How it works" pop-up and the watering review.
// It only reads progress; every change is sent to the background script as an action.
import { useEffect, useState } from 'preact/hooks';
import { ENABLED_KEY, isEnabledValue } from '../settings';
import { LANGUAGE_INFO, type Language } from '../languages';
import { type AccessoryId, milestoneCopy, pendingMilestone, type Progress, type QuestId, type SavedWord, sendAction, watchProgress, WATER_BATCH, wiltingWords } from '../progress';
import { COLOR, css, PAGE_FONT_CSS, type TabId, WavyNav } from '../ui';
import { ACCOUNTS_ENABLED } from '../config';
import { needsSetup, nextCard } from '../onboarding/finish';
import { FinishSetup } from './FinishSetup';
import { joinNames, mainService, resumeUrl, SERVICE_INFO } from '../platforms/services';
import { OnboardingFlow } from '../onboarding/Flow';
import { Home } from './Home';
import { Settings } from './Settings';
import { ProSheet } from './ProSheet';
import { type Account, endPlan, planOf, saveAccount, startTrial, watchAccount } from '../account';
import { Milestone } from './Milestone';
import { LanguageFlow } from './LanguageFlow';
import { HowItWorks } from './HowItWorks';
import { Progress as ProgressTab } from './Progress';
import { Quests } from './Quests';
import { Wardrobe } from './Wardrobe';
import { Words, WaterView } from './Words';
import { questsLeft } from '../progress';

const BACKGROUND: Record<TabId, string> = { home: COLOR.sun, words: COLOR.pink, progress: COLOR.cobalt, quests: COLOR.tangerine, wardrobe: COLOR.lilac };

const pageCss = `${PAGE_FONT_CSS}
html, body { margin: 0; width: 360px; height: 600px; overflow: hidden; }
button { font: inherit; }
button:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
`;

export function ProductPopup() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [language, setLanguage] = useState<Language>('fr');
  const [tab, setTab] = useState<TabId>('home');
  const [how, setHow] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [settings, setSettings] = useState(false);
  /** Onboarding is running here, started on this card (set by "Finish setting up"). */
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const [pro, setPro] = useState(false);
  /** undefined until the account has been read; null if nobody is signed in. */
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [water, setWater] = useState<SavedWord[] | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [serviceTab, setServiceTab] = useState<{ id: number; windowId: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(
    () =>
      watchProgress((p, which) => {
        setProgress(p);
        setLanguage(which);
      }),
    [],
  );
  useEffect(() => watchAccount(setAccount), []);
  // Someone new starts onboarding here. Once it has started it stays open until it is finished, even though the first
  // answer being saved means they are no longer "new" (which would swap it for "Finish setting up" half way).
  const brandNew = !!progress && (!progress.onboarding || (progress.onboarding.step === 0 && !progress.onboarding.done));
  useEffect(() => {
    if (brandNew) setResumeAt((at) => at ?? 1);
  }, [brandNew]);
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

  const wanted = progress ? SERVICE_INFO[mainService(progress.lastWatch, progress.onboarding?.services)].pattern : null;
  useEffect(() => {
    if (!wanted) return;
    void browser.tabs
      .query({ url: wanted })
      .then((tabs) => {
        const tab = tabs.find((t) => t.id !== undefined);
        setServiceTab(tab && tab.id !== undefined ? { id: tab.id, windowId: tab.windowId } : null);
      })
      .catch(() => setServiceTab(null));
  }, [wanted]);

  if (!progress || (ACCOUNTS_ENABLED && account === undefined)) return <style>{pageCss}</style>;

  // Setup isn't finished. Onboarding runs right here in the popup: from the first card for someone new, and if they
  // closed it part-way the popup offers to finish it ("Finish setting up") and picks up at the next card.
  if (needsSetup(progress)) {
    if (brandNew || resumeAt !== null) {
      return (
        <>
          <style>{pageCss}</style>
          <div style={css({ width: 360, height: 600, background: COLOR.cream, overflow: 'hidden' })}>
            <OnboardingFlow startAt={resumeAt ?? 1} onFinished={() => setResumeAt(null)} />
          </div>
        </>
      );
    }
    return (
      <>
        <style>{pageCss}</style>
        <FinishSetup progress={progress} onFinish={() => setResumeAt(nextCard(progress))} />
      </>
    );
  }

  // The first time the popup opens after onboarding, the pop-up explains how it works.
  const firstOpen = !!progress.onboarding?.done && !progress.seen.howItWorks;
  const showHow = how || firstOpen;
  // A milestone waits for the popup to be opened, and is shown once.
  const milestone = pendingMilestone(progress);
  const closeHow = () => {
    setHow(false);
    if (!progress.seen.howItWorks) void sendAction({ type: 'seenHowItWorks' }, language);
  };
  // The service on the open button: the one they were last watching on, else the first they picked.
  const picked = progress.onboarding?.services;
  const service = mainService(progress.lastWatch, picked);
  // A saved resume place is a path on Netflix or a full address on another service.
  const open = (address?: string | null) => void browser.tabs.create({ url: address ? resumeUrl(address) : SERVICE_INFO[service].home });
  // If the service is already open in a tab (the extension may see tabs on the sites it runs on), the button goes back to it.
  const goToService = async () => {
    if (serviceTab) {
      await browser.tabs.update(serviceTab.id, { active: true }).catch(() => undefined);
      await browser.windows.update(serviceTab.windowId, { focused: true }).catch(() => undefined);
      window.close();
    } else open();
  };

  const toggle = () => {
    void browser.storage.local.set({ [ENABLED_KEY]: !enabled });
    setEnabled(!enabled);
  };
  /** Start the free week. A stand-in until billing exists: it is only noted on this computer. */
  const startPlan = async () => {
    if (account) await saveAccount(startTrial(account, Date.now()));
  };

  const content = () => {
    if (water) {
      return (
        <WaterView
          words={water}
          onBack={() => setWater(null)}
          onDone={(results) => {
            void sendAction({ type: 'water', results }, language);
            setWater(null);
            setTab('words');
          }}
        />
      );
    }
    switch (tab) {
      case 'home':
        return <Home progress={progress} languageName={LANGUAGE_INFO[language].name} serviceName={SERVICE_INFO[service].name} now={now} enabled={enabled} fadingWords={wiltingWords(progress, now).length} onToggle={toggle} onSettings={() => setSettings(true)} serviceOpen={!!serviceTab} onOpen={() => void goToService()} onLanguage={() => setSwitching(true)} onReview={() => setTab('words')} />;
      case 'words':
        return <Words progress={progress} language={language} languageName={LANGUAGE_INFO[language].name} now={now} onWater={() => setWater(wiltingWords(progress, now).slice(0, WATER_BATCH))} />;
      case 'progress':
        return <ProgressTab progress={progress} languageName={LANGUAGE_INFO[language].name} now={now} onWords={() => setTab('words')} />;
      case 'quests':
        return <Quests progress={progress} now={now} onClaimQuest={(id: QuestId) => void sendAction({ type: 'claimQuest', id }, language)} onClaimChallenge={() => void sendAction({ type: 'claimChallenge' }, language)} />;
      case 'wardrobe':
        return <Wardrobe progress={progress} onBack={() => setTab('home')} onTap={async (id: AccessoryId) => (await sendAction({ type: 'tapItem', id }, language)).message} />;
    }
  };

  return (
    <>
      <style>{pageCss}</style>
      <div style={css({ position: 'relative', width: 360, height: 600, borderRadius: 0, overflow: 'hidden' })}>
        {content()}
        {!water && <WavyNav active={tab} onSelect={setTab} questsLeft={questsLeft(progress)} />}
        {milestone && !showHow && !switching && !water && <Milestone copy={milestoneCopy(milestone, LANGUAGE_INFO[language].name)} onClose={() => void sendAction({ type: 'milestoneSeen' }, language)} />}
        {settings && !water && (
          <Settings
            progress={progress}
            language={language}
            accountsOn={ACCOUNTS_ENABLED}
            account={account ?? null}
            now={now}
            version={browser.runtime.getManifest().version}
            onBack={() => setSettings(false)}
            onLanguage={() => {
              setSettings(false);
              setSwitching(true);
            }}
            onHow={() => {
              setSettings(false);
              setHow(true);
            }}
            onGetPro={() => setPro(true)}
            onLeavePro={() => account && void saveAccount(endPlan(account))}
            onSignOut={() => {
              setSettings(false);
              void saveAccount(null);
            }}
            onDelete={() => {
              // Everything on this computer goes, and the popup starts onboarding again from the first card.
              void (async () => {
                await browser.storage.local.clear();
                setSettings(false);
                setResumeAt(null);
              })();
            }}
          />
        )}
        {switching && !water && <LanguageFlow language={language} progress={progress} plan={planOf(account)} onStartTrial={startPlan} onClose={() => setSwitching(false)} />}
        {pro && ACCOUNTS_ENABLED && (
          <div style={css({ position: 'absolute', inset: 0, zIndex: 7 })}>
            <ProSheet
              onClose={() => setPro(false)}
              onStart={async () => {
                await startPlan();
                setPro(false);
              }}
              onSwitch={() => {
                setPro(false);
                setSettings(false);
                setSwitching(true);
              }}
            />
          </div>
        )}
        {showHow && !water && <HowItWorks language={language} serviceNames={joinNames(picked?.length ? picked : ['netflix'])} firstService={SERVICE_INFO[picked?.[0] ?? 'netflix'].name} onOpen={() => { void browser.tabs.create({ url: SERVICE_INFO[picked?.[0] ?? 'netflix'].home }); closeHow(); }} onClose={closeHow} />}
      </div>
    </>
  );
}

// The six onboarding cards, recreated from design/handoff/screens/V9*.dc.html and V10Path.dc.html. Sizes, colours and copy are
// the design's. Each card is 360 x 600 and receives what it needs; the page above keeps the answers.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { LANGUAGE_INFO, type Language } from '../languages';
import type { ServiceId } from '../platforms/types';
import { levelInfo } from '../progress/levels';
import { CircleButton, COLOR, css, Dots, FONT } from '../ui';
import { LEVEL_START_HOURS, project } from './projection';

// ---- Shared pieces ----

function Frame({ background, color = COLOR.ink, padding = '22px', children, testId }: { background: string; color?: string; padding?: string; children: ComponentChildren; testId: string }) {
  return (
    <section
      data-testid={testId}
      style={css({
        width: 360,
        height: 600,
        boxSizing: 'border-box',
        background,
        borderRadius: 32,
        padding,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONT.body,
        color,
        overflow: 'hidden',
        position: 'relative',
      })}
    >
      {children}
    </section>
  );
}

interface Tone {
  backBg: string;
  stroke: string;
  track: string;
  fill: string;
}
const LIGHT_ON_COLOUR: Tone = { backBg: 'rgba(18,18,18,0.08)', stroke: COLOR.ink, track: 'rgba(18,18,18,0.12)', fill: COLOR.ink };

/** How many cards there are. */
export const CARD_COUNT = 6;

/** Back button, a progress bar and "n/6". */
export function TopBar({ step, total = CARD_COUNT, onBack, tone = LIGHT_ON_COLOUR }: { step: number; total?: number; onBack: () => void; tone?: Tone }) {
  return (
    <div style={css({ display: 'flex', alignItems: 'center', gap: 16, position: 'relative' })}>
      <button
        type="button"
        className="b"
        aria-label="Back"
        onClick={onBack}
        style={css({ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: tone.backBg, border: 'none', padding: 0, cursor: 'pointer' })}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M11 4L6 9l5 5" stroke={tone.stroke} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div role="img" aria-label={`Step ${step} of ${total}`} style={css({ flex: 1, height: 8, borderRadius: 4, background: tone.track, overflow: 'hidden' })}>
        <div style={css({ width: `${Math.round((step / total) * 100)}%`, height: '100%', background: tone.fill, borderRadius: 4 })} />
      </div>
      <span style={css({ fontSize: 13, fontWeight: 500 })}>{step}/{total}</span>
    </div>
  );
}

const SPARKLE_OUTLINE = 'M12 1 C13 9 15 11 23 12 C15 13 13 15 12 23 C11 15 9 13 1 12 C9 11 11 9 12 1Z';

// ---- 1. Hook ----

const HOOK_LANGS = [
  { n: 'French', w: 55, word: 'plage', dot: COLOR.tangerine },
  { n: 'Spanish', w: 64, word: 'playa', dot: COLOR.sun },
  { n: 'Japanese', w: 77, word: '浜辺', dot: COLOR.lilac },
  { n: 'Italian', w: 52, word: 'spiaggia', dot: COLOR.coral },
  { n: 'Korean', w: 59, word: '해변', dot: COLOR.purple },
  { n: 'German', w: 62, word: 'Strand', dot: COLOR.periwinkle },
  { n: 'Portuguese', w: 91, word: 'praia', dot: COLOR.tangerine },
];
const CYCLE_MS = 1900;

export const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function HookCard({ onNext }: { onNext: () => void }) {
  const [i, setI] = useState(0);
  const reduced = prefersReducedMotion();
  useEffect(() => {
    // With reduced motion the pill stays on the first language.
    if (reduced) return;
    const timer = setInterval(() => setI((n) => (n + 1) % HOOK_LANGS.length), CYCLE_MS);
    return () => clearInterval(timer);
  }, [reduced]);
  const current = HOOK_LANGS[i]!;

  return (
    <Frame background={COLOR.sun} padding="30px 24px 22px" testId="card-hook">
      <h1 style={css({ margin: 0, fontFamily: FONT.display, fontWeight: 600, fontSize: 40, lineHeight: 1.04, letterSpacing: '-1.3px' })}>
        Learn{' '}
        <span
          aria-live="polite"
          data-testid="hook-pill"
          style={css({ display: 'inline-flex', alignItems: 'center', gap: 10, verticalAlign: 'middle', background: COLOR.ink, color: COLOR.white, borderRadius: 999, padding: '6px 6px 6px 18px', fontFamily: FONT.body, fontSize: 16, fontWeight: 500, letterSpacing: 0, margin: '0 2px 4px' })}
        >
          <span style={css({ display: 'block', height: 24, overflow: 'hidden', width: current.w, transition: reduced ? 'none' : 'width 420ms cubic-bezier(.6,0,.2,1)' })}>
            <span style={css({ display: 'flex', flexDirection: 'column', transform: `translateY(${-24 * i}px)`, transition: reduced ? 'none' : 'transform 520ms cubic-bezier(.7,0,.2,1)' })}>
              {HOOK_LANGS.map((l, n) => (
                <span key={l.n} aria-hidden={n === i ? undefined : 'true'} style={css({ display: 'block', height: 24, lineHeight: '24px', whiteSpace: 'nowrap' })}>{l.n}</span>
              ))}
            </span>
          </span>
          <span style={css({ display: 'inline-flex', width: 30, height: 30, borderRadius: '50%', background: current.dot, alignItems: 'center', justifyContent: 'center', transition: reduced ? 'none' : 'background 420ms' })}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </span>
        <br />
        from the shows you already watch
      </h1>
      <p style={css({ margin: '12px 0 0', fontSize: 15, lineHeight: 1.45, maxWidth: 300 })}>
        Your captions slowly switch language while you binge. No lessons, no flashcards, no extra time.
      </p>

      <svg width="280" height="251" viewBox="0 0 368 330" role="img" aria-label="A smiling orange flower character peeking over a TV whose caption mixes English with the language you're learning" style={css({ margin: '8px auto 0', display: 'block' })}>
        <g fill={COLOR.coral}>
          <circle cx="141" cy="175" r="40" /><circle cx="118" cy="214.8" r="40" /><circle cx="72" cy="214.8" r="40" /><circle cx="49" cy="175" r="40" /><circle cx="72" cy="135.2" r="40" /><circle cx="118" cy="135.2" r="40" /><circle cx="95" cy="175" r="44" />
        </g>
        <g fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="2.5">
          <circle cx="274" cy="78" r="22" /><circle cx="262" cy="98.8" r="22" /><circle cx="238" cy="98.8" r="22" /><circle cx="226" cy="78" r="22" /><circle cx="238" cy="57.2" r="22" /><circle cx="262" cy="57.2" r="22" />
        </g>
        <circle cx="250" cy="78" r="27" fill={COLOR.tangerine} />
        <circle cx="241" cy="73" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="243" cy="74" r="3.5" fill={COLOR.ink} />
        <circle cx="261" cy="73" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="263" cy="74" r="3.5" fill={COLOR.ink} />
        <path d="M244 87 Q252 94 260 87" stroke={COLOR.ink} stroke-width="2.5" fill="none" stroke-linecap="round" />
        <rect x="70" y="98" width="236" height="164" rx="30" fill={COLOR.white} stroke={COLOR.ink} stroke-width="3" />
        <rect x="86" y="114" width="204" height="132" rx="20" fill={COLOR.ink} />
        <circle cx="232" cy="99" r="8" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="2.5" />
        <circle cx="268" cy="99" r="8" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="2.5" />
        <text x="188" y="207" text-anchor="middle" font-family="Inter, sans-serif" font-size="15" font-weight="500" fill={COLOR.white}>
          I'm going to the <tspan fill={current.dot} text-decoration="underline">{current.word}</tspan>.
        </text>
        <path d="M128 262 L112 300 M248 262 L264 300" stroke={COLOR.ink} stroke-width="3" stroke-linecap="round" />
        <path d="M100 300 H124 M252 300 H276" stroke={COLOR.ink} stroke-width="3" stroke-linecap="round" />
        <path d="M318 26 C318 18 328 18 328 25 C328 18 338 18 338 26 C338 33 328 38 328 42 C328 38 318 33 318 26Z" fill={COLOR.ink} />
        <path d="M36 30 C37 38 40 41 48 42 C40 43 37 46 36 54 C35 46 32 43 24 42 C32 41 35 38 36 30Z" fill="none" stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
        <path d="M336 196 C337 204 340 207 348 208 C340 209 337 212 336 220 C335 212 332 209 324 208 C332 207 335 204 336 196Z" fill="none" stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
        <g fill={COLOR.purple}><circle cx="40" cy="282" r="9" /><circle cx="58" cy="282" r="9" /><circle cx="49" cy="273" r="9" /><circle cx="49" cy="291" r="9" /></g>
      </svg>

      <div style={css({ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', width: '100%' })}>
        <Dots count={CARD_COUNT} index={0} />
        <CircleButton label="Let's go" onClick={onNext} circle={COLOR.tangerine} testId="hook-next" />
      </div>
    </Frame>
  );
}

// ---- 2. Language ----

export interface LanguageOption {
  code: string;
  native: string;
  en: string;
  width: string;
  /** French and Spanish can be picked. The others are on the way. */
  available: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'fr', native: 'Français', en: 'French', width: 'calc(50% - 4px)', available: true },
  { code: 'es', native: 'Español', en: 'Spanish', width: 'calc(50% - 4px)', available: true },
  { code: 'ja', native: '日本語', en: 'Japanese', width: 'calc(38% - 4px)', available: false },
  { code: 'it', native: 'Italiano', en: 'Italian', width: 'calc(62% - 4px)', available: false },
  { code: 'ko', native: '한국어', en: 'Korean', width: 'calc(62% - 4px)', available: false },
  { code: 'de', native: 'Deutsch', en: 'German', width: 'calc(38% - 4px)', available: false },
  { code: 'pt', native: 'Português', en: 'Portuguese', width: 'calc(50% - 4px)', available: false },
  { code: 'hi', native: 'हिन्दी', en: 'Hindi', width: 'calc(50% - 4px)', available: false },
];

const BLUE_TONE: Tone = { backBg: 'rgba(255,255,255,0.14)', stroke: COLOR.white, track: 'rgba(255,255,255,0.2)', fill: COLOR.sun };

export function LanguageCard({ picked, onPick, onBack, onNext, onInterest }: { picked: Language; onPick: (code: Language) => void; onBack: () => void; onNext: () => void; onInterest: (code: string) => void }) {
  const [noted, setNoted] = useState<string | null>(null);
  const chosen = LANGUAGES.find((l) => l.code === picked) ?? LANGUAGES[0]!;

  return (
    <Frame background={COLOR.cobalt} color={COLOR.white} testId="card-language">
      <svg width="160" height="160" viewBox="0 0 210 210" aria-hidden="true" style={css({ position: 'absolute', right: -54, bottom: 50 })}>
        <g fill={COLOR.lilac}><circle cx="105" cy="55" r="48" /><circle cx="155" cy="105" r="48" /><circle cx="105" cy="155" r="48" /><circle cx="55" cy="105" r="48" /></g>
        <circle cx="105" cy="105" r="50" fill={COLOR.lilac} />
        <circle cx="88" cy="98" r="9" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2.5" /><circle cx="85" cy="99" r="4.5" fill={COLOR.ink} />
        <circle cx="116" cy="98" r="9" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2.5" /><circle cx="113" cy="99" r="4.5" fill={COLOR.ink} />
        <ellipse cx="100" cy="122" rx="7" ry="9" fill={COLOR.ink} />
      </svg>

      <TopBar step={2} onBack={onBack} tone={BLUE_TONE} />
      <h1 style={css({ margin: '20px 0 14px', fontFamily: FONT.display, fontWeight: 600, fontSize: 32, lineHeight: 1.05, letterSpacing: '-1px', position: 'relative' })}>What do you want to learn?</h1>

      <div style={css({ display: 'flex', flexWrap: 'wrap', gap: 8, position: 'relative' })}>
        {LANGUAGES.map((l) => {
          const isPicked = l.code === picked;
          return (
            <button
              key={l.code}
              type="button"
              data-testid={`lang-${l.code}`}
              aria-pressed={isPicked ? 'true' : 'false'}
              title={l.available ? undefined : "Tap to be told when it's ready"}
              onClick={() => {
                if (l.available) {
                  onPick(l.code as Language);
                  setNoted(null);
                } else {
                  setNoted(l.code);
                  onInterest(l.code);
                }
              }}
              style={css({
                width: l.width,
                minHeight: 56,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'center',
                gap: 1,
                padding: '8px 14px',
                borderRadius: 22,
                fontFamily: FONT.body,
                cursor: 'pointer',
                textAlign: 'left',
                position: 'relative',
                border: 'none',
                ...(isPicked
                  ? { background: COLOR.sun, color: COLOR.ink, transform: 'rotate(-2deg)' }
                  : { background: 'rgba(255,255,255,0.12)', color: COLOR.white }),
              })}
            >
              <span lang={l.code} style={css({ fontFamily: FONT.display, fontSize: 19, fontWeight: 600, letterSpacing: '-0.4px', lineHeight: 1.1 })}>{l.native}</span>
              <span style={css({ fontSize: 12, opacity: isPicked ? 0.75 : 1 })}>{l.en}</span>
              {!l.available && (
                <span style={css({ position: 'absolute', bottom: 9, right: 8, fontSize: 9, fontWeight: 700, borderRadius: 999, padding: '2px 6px', background: COLOR.white, color: COLOR.cobalt })}>Soon</span>
              )}
            </button>
          );
        })}
      </div>

      <div style={css({ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12, position: 'relative' })}>
        <div style={css({ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 16px', borderRadius: 999, border: '1.5px solid rgba(255,255,255,0.5)', color: COLOR.white, fontSize: 14, boxSizing: 'border-box' })}>
          I speak <b>English</b>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" stroke={COLOR.white} stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </div>
        <span aria-live="polite" data-testid="lang-note" style={css({ fontSize: 13, fontWeight: 600 })}>{noted ? "We'll let you know" : ''}</span>
      </div>

      <div style={css({ marginTop: 'auto', position: 'relative' })}>
        <CircleButton label={`Learn ${chosen.en}`} onClick={onNext} circle={COLOR.sun} testId="language-next" />
      </div>
    </Frame>
  );
}

// ---- 3. Where do you watch ----

export interface ServiceOption {
  id: ServiceId;
  name: string;
  note: string;
  width: string;
  /** Shown but can't be picked yet. */
  soon?: boolean;
}

/** The order and widths are the design's (V9Services). YouTube is drawn as "Coming soon". */
export const SERVICES: ServiceOption[] = [
  { id: 'netflix', name: 'Netflix', note: 'Ready to go', width: 'calc(44% - 4px)' },
  { id: 'prime', name: 'Prime Video', note: 'Needs English subtitles', width: 'calc(56% - 4px)' },
  { id: 'crave', name: 'Crave', note: 'Needs English subtitles', width: 'calc(56% - 4px)' },
  { id: 'youtube', name: 'YouTube', note: 'Coming soon', width: 'calc(44% - 4px)', soon: true },
];

const CORAL_TONE: Tone = { backBg: 'rgba(18,18,18,0.08)', stroke: COLOR.ink, track: 'rgba(18,18,18,0.12)', fill: COLOR.ink };

export function ServicesCard({ picked, onToggle, onBack, onNext }: { picked: ServiceId[]; onToggle: (id: ServiceId) => void; onBack: () => void; onNext: () => void }) {
  return (
    <Frame background={COLOR.coral} testId="card-services">
      <TopBar step={3} onBack={onBack} tone={CORAL_TONE} />
      <h1 style={css({ margin: '20px 0 6px', fontFamily: FONT.display, fontWeight: 600, fontSize: 32, lineHeight: 1.05, letterSpacing: '-1px' })}>Where do you watch?</h1>
      <p style={css({ margin: '0 0 16px', fontSize: 14, lineHeight: 1.4 })}>Pick all that apply. We switch on by ourselves on each one.</p>
      <div role="group" aria-label="Where you watch" style={css({ display: 'flex', flexWrap: 'wrap', gap: 8 })}>
        {SERVICES.map((s) => {
          const on = picked.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className="b"
              data-testid={`service-${s.id}`}
              aria-pressed={on ? 'true' : 'false'}
              aria-disabled={s.soon ? 'true' : undefined}
              onClick={() => {
                if (!s.soon) onToggle(s.id);
              }}
              style={css({
                width: s.width,
                minHeight: 74,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'center',
                gap: 3,
                padding: '10px 16px',
                borderRadius: 26,
                border: 'none',
                fontFamily: FONT.body,
                textAlign: 'left',
                color: COLOR.ink,
                cursor: s.soon ? 'default' : 'pointer',
                ...(on ? { background: COLOR.sun, transform: `rotate(${s.id === 'prime' ? 2 : -2}deg)` } : { background: 'rgba(255,255,255,0.4)' }),
                ...(s.soon ? { opacity: 0.6 } : {}),
              })}
            >
              <span style={css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 6 })}>
                <span style={css({ fontFamily: FONT.display, fontSize: 21, fontWeight: 600, letterSpacing: '-0.4px', lineHeight: 1.1 })}>{s.name}</span>
                {on && (
                  <span style={css({ width: 22, height: 22, flex: 'none', borderRadius: '50%', background: COLOR.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
                    <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2.5 6.2l2.3 2.3 4.7-5" stroke={COLOR.white} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </span>
                )}
              </span>
              <span style={css({ fontSize: 12, opacity: 0.8 })}>{s.note}</span>
            </button>
          );
        })}
      </div>
      <svg width="140" height="120" viewBox="0 0 120 120" aria-hidden="true" style={css({ position: 'absolute', right: -24, bottom: 74 })}>
        <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5">
          <circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" />
        </g>
        <g fill={COLOR.tangerine}>
          <circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /><circle cx="60" cy="60" r="31" />
        </g>
        <circle cx="49" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="50.5" cy="57" r="3.6" fill={COLOR.ink} />
        <circle cx="71" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="72.5" cy="57" r="3.6" fill={COLOR.ink} />
        <path d="M51 70 Q60 78 69 70" stroke={COLOR.ink} stroke-width="2.6" fill="none" stroke-linecap="round" />
        <circle cx="41" cy="69" r="4" fill={COLOR.pink} /><circle cx="79" cy="69" r="4" fill={COLOR.pink} />
        <g transform="rotate(-12 64 20)"><ellipse cx="64" cy="20" rx="30" ry="11" fill={COLOR.ink} /><circle cx="67" cy="8" r="4" fill={COLOR.ink} /></g>
      </svg>
      <div style={css({ marginTop: 'auto', position: 'relative' })}>
        <CircleButton label="Continue" onClick={onNext} circle={COLOR.sun} disabled={picked.length === 0} testId="services-next" />
      </div>
    </Frame>
  );
}

// ---- 4. Level ----

export interface LevelOption {
  id: string;
  label: string;
  sub: string;
  mix: string;
  color: string;
}

export const LEVELS: LevelOption[] = [
  { id: 'none', label: 'Nothing yet', sub: '', mix: '5%', color: COLOR.coral },
  { id: 'few', label: 'A few words', sub: '', mix: '15%', color: COLOR.tangerine },
  { id: 'basic', label: 'Basic conversations', sub: '', mix: '30%', color: COLOR.sun },
  { id: 'shows', label: 'I follow some shows', sub: '', mix: '50%', color: COLOR.cobalt },
];

/** The four answers, worded for a language: its own examples, and its name on the first. */
export function levelOptions(language: Language): LevelOption[] {
  const { name, levelLines } = LANGUAGE_INFO[language];
  return LEVELS.map((o) => ({ ...o, sub: levelLines[o.id as keyof typeof levelLines], mix: o.id === 'none' ? `${o.mix} ${name}` : o.mix }));
}

/**
 * The level card, for any language: its name and example words come from `language`. `bar` and `cta` are for when
 * it is the second step of adding a language (V8LevelSpanish: step 2 of 2, button "Start Spanish").
 */
export function LevelCard({ language, picked, onPick, onBack, onNext, bar, cta = 'Continue' }: { language: Language; picked: string; onPick: (id: string) => void; onBack: () => void; onNext: () => void; bar?: { step: number; total: number }; cta?: string }) {
  const name = LANGUAGE_INFO[language].name;
  const options = levelOptions(language);
  return (
    <Frame background={COLOR.lilac} testId="card-level">
      <TopBar step={bar?.step ?? 4} total={bar?.total} onBack={onBack} />
      <h1 style={css({ margin: '20px 0 6px', fontFamily: FONT.display, fontWeight: 600, fontSize: 32, lineHeight: 1.05, letterSpacing: '-1px' })}>How much {name} do you know?</h1>
      <p style={css({ margin: '0 0 14px', fontSize: 14, lineHeight: 1.4 })}>We'll set how many words turn {name}. You can change it anytime.</p>

      <div style={css({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        {options.map((o) => {
          const on = picked === o.id;
          return (
            <button
              key={o.id}
              type="button"
              data-testid={`level-${o.id}`}
              aria-pressed={on ? 'true' : 'false'}
              onClick={() => onPick(o.id)}
              style={css({
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                width: '100%',
                minHeight: 60,
                boxSizing: 'border-box',
                padding: '8px 14px 8px 12px',
                borderRadius: 22,
                fontFamily: FONT.body,
                cursor: 'pointer',
                position: 'relative',
                ...(on
                  ? { background: COLOR.ink, color: COLOR.white, border: `2px solid ${COLOR.ink}` }
                  : { background: 'rgba(255,255,255,0.55)', color: COLOR.ink, border: '2px solid transparent' }),
              })}
            >
              <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" style={css({ flex: 'none' })}>
                <g fill={o.color}><circle cx="17" cy="8" r="7" /><circle cx="25" cy="13" r="7" /><circle cx="25" cy="21" r="7" /><circle cx="17" cy="26" r="7" /><circle cx="9" cy="21" r="7" /><circle cx="9" cy="13" r="7" /><circle cx="17" cy="17" r="8" /></g>
              </svg>
              <span style={css({ display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'left', flex: 1 })}>
                <span style={css({ fontSize: 16, fontWeight: 600 })}>{o.label}</span>
                <span style={css({ fontSize: 13, opacity: 0.72 })}>{o.sub}</span>
              </span>
              <span style={css({ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '5px 10px', background: on ? COLOR.sun : 'rgba(18,18,18,0.08)', color: COLOR.ink })}>{o.mix}</span>
            </button>
          );
        })}
      </div>

      <svg width="110" height="88" viewBox="0 0 150 120" aria-hidden="true" style={css({ position: 'absolute', right: -16, bottom: 76 })}>
        <g fill={COLOR.cobalt}>
          <rect x="62" y="20" width="22" height="80" rx="11" />
          <rect x="62" y="20" width="22" height="80" rx="11" transform="rotate(45 73 60)" />
          <rect x="62" y="20" width="22" height="80" rx="11" transform="rotate(90 73 60)" />
          <rect x="62" y="20" width="22" height="80" rx="11" transform="rotate(135 73 60)" />
        </g>
        <circle cx="66" cy="56" r="6" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="67" cy="57" r="3" fill={COLOR.ink} />
        <circle cx="82" cy="56" r="6" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="83" cy="57" r="3" fill={COLOR.ink} />
        <path d="M14 22 C15 29 18 32 25 33 C18 34 15 37 14 44 C13 37 10 34 3 33 C10 32 13 29 14 22Z" fill="none" stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
      </svg>

      <div style={css({ marginTop: 'auto', position: 'relative' })}>
        <CircleButton label={cta} onClick={onNext} circle={COLOR.tangerine} testId="level-next" />
      </div>
    </Frame>
  );
}

// ---- 5. Goal ----

const GOAL_HINTS: Record<number, string> = {
  10: 'A few scenes. Easy to keep up on busy days.',
  20: 'About one episode. The sweet spot for most people.',
  30: "An episode and a bit. You'll level up fast.",
  45: 'A proper binge. Your flower will grow quickly.',
};

/** Where each goal flower sits, at the group's final (0.8 scaled) size. Sizes are the design's times 0.8. */
const SCALE = 0.8;
const px = (n: number) => Math.round(n * SCALE * 100) / 100;

type Petals = { cx: number; cy: number }[];
const ring = (n: number, r: number, offset = 0): Petals =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n + offset;
    return { cx: Math.round((50 + Math.cos(a) * r) * 100) / 100, cy: Math.round((50 + Math.sin(a) * r) * 100) / 100 };
  });

interface GoalFlower {
  minutes: number;
  label: string;
  left: number;
  top: number;
  size: number;
  rotate: number;
  numberSize: number;
  numberColor: string;
  fill: string;
  /** Round petals around a centre, or four rounded bars. */
  petals?: { points: Petals; r: number; centre: number };
  bars?: boolean;
}

const GOAL_FLOWERS: GoalFlower[] = [
  { minutes: 10, label: 'casual', left: 4, top: 18, size: 136, rotate: -8, numberSize: 38, numberColor: COLOR.ink, fill: COLOR.sun, petals: { points: ring(4, 24, -Math.PI / 2), r: 24, centre: 30 } },
  { minutes: 20, label: 'regular', left: 196, top: 0, size: 168, rotate: 6, numberSize: 46, numberColor: COLOR.ink, fill: COLOR.tangerine, petals: { points: ring(6, 28, 0), r: 20, centre: 30 } },
  { minutes: 30, label: 'serious', left: 22, top: 166, size: 150, rotate: 4, numberSize: 40, numberColor: COLOR.white, fill: COLOR.cobalt, bars: true },
  { minutes: 45, label: 'intense', left: 206, top: 172, size: 152, rotate: -5, numberSize: 40, numberColor: COLOR.ink, fill: COLOR.lilac, petals: { points: ring(8, 32, 0), r: 17, centre: 34 } },
];

function GoalShape({ f, selected }: { f: GoalFlower; selected: boolean }) {
  const outline = selected ? 5 : 0;
  if (f.bars) {
    const bar = (deg: number) => <rect key={deg} x="36" y="4" width="28" height="92" rx="14" {...(deg ? { transform: `rotate(${deg} 50 50)` } : {})} />;
    return (
      <>
        <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width={outline}>{[0, 45, 90, 135].map(bar)}</g>
        <g fill={f.fill}>{[0, 45, 90, 135].map(bar)}<circle cx="50" cy="50" r="26" /></g>
      </>
    );
  }
  const { points, r, centre } = f.petals!;
  return (
    <>
      <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width={outline}>{points.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={r} />)}</g>
      <g fill={f.fill}>{points.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={r} />)}<circle cx="50" cy="50" r={centre} /></g>
    </>
  );
}

export function GoalCard({ minutes, nudge, onMinutes, onNudge, onBack, onNext }: { minutes: number; nudge: boolean; onMinutes: (m: number) => void; onNudge: (on: boolean) => void; onBack: () => void; onNext: () => void }) {
  const reduced = prefersReducedMotion();
  return (
    <Frame background={COLOR.pink} testId="card-goal">
      <TopBar step={5} onBack={onBack} />
      <h1 style={css({ margin: '18px 0 0', fontFamily: FONT.display, fontWeight: 600, fontSize: 36, lineHeight: 1.06, letterSpacing: '-1.1px' })}>
        I'll watch{' '}
        <span style={css({ display: 'inline-flex', alignItems: 'center', gap: 8, verticalAlign: 'middle', background: COLOR.ink, color: COLOR.sun, borderRadius: 999, padding: '3px 14px 3px 7px', fontSize: 25, letterSpacing: '-0.6px', marginBottom: 4 })}>
          <svg width="24" height="24" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 1.5c1.6 4 6 5.6 6 10.5a6 6 0 0 1-12 0c0-2.8 1.5-4.3 3-5.6 0 2 1.2 3 2.2 3C8.6 7 8.6 4.3 10 1.5z" fill={COLOR.tangerine} />
          </svg>
          <span data-testid="goal-minutes">{minutes} min</span>
        </span>
        <br />a day
      </h1>
      <p aria-live="polite" style={css({ margin: '8px 0 0', fontSize: 14, lineHeight: 1.4 })}>{GOAL_HINTS[minutes]}</p>

      <div style={css({ height: 262, marginTop: 8 })}>
        <div style={css({ position: 'relative', height: px(326), width: px(384), marginLeft: 4 })}>
          <svg width={px(40)} height={px(40)} viewBox="0 0 24 24" aria-hidden="true" style={css({ position: 'absolute', left: px(160), top: px(140) })}>
            <path d={SPARKLE_OUTLINE} fill={COLOR.white} stroke={COLOR.ink} stroke-width="1.6" stroke-linejoin="round" />
          </svg>
          <svg width={px(20)} height={px(20)} viewBox="0 0 20 20" aria-hidden="true" style={css({ position: 'absolute', right: px(2), top: px(150) })}>
            <path d="M0 6 C0 -2 10 -2 10 5 C10 -2 20 -2 20 6 C20 13 10 18 10 20 C10 18 0 13 0 6Z" fill={COLOR.ink} />
          </svg>

          {GOAL_FLOWERS.map((f) => {
            const on = minutes === f.minutes;
            return (
              <button
                key={f.minutes}
                type="button"
                data-testid={`goal-${f.minutes}`}
                aria-pressed={on ? 'true' : 'false'}
                title={`${f.minutes} minutes a day`}
                onClick={() => onMinutes(f.minutes)}
                style={css({
                  position: 'absolute',
                  left: px(f.left),
                  top: px(f.top),
                  width: px(f.size),
                  height: px(f.size),
                  border: 'none',
                  background: 'transparent',
                  padding: 0,
                  cursor: 'pointer',
                  transform: `rotate(${f.rotate}deg) scale(${on ? 1.06 : 0.94})`,
                  transition: reduced ? 'none' : 'transform 320ms cubic-bezier(.3,1.6,.5,1)',
                })}
              >
                <svg width={px(f.size)} height={px(f.size)} viewBox="0 0 100 100" aria-hidden="true" style={css({ position: 'absolute', inset: 0, overflow: 'visible' })}>
                  <GoalShape f={f} selected={on} />
                </svg>
                <span style={css({ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: f.numberColor })}>
                  <span style={css({ fontFamily: FONT.display, fontSize: px(f.numberSize), fontWeight: 700, lineHeight: 1, letterSpacing: `${px(-1.5)}px` })}>{f.minutes}</span>
                  <span style={css({ fontSize: px(12), fontWeight: 600 })}>{f.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={css({ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 })}>
        <span style={css({ flex: 1, fontSize: 14, lineHeight: 1.35 })}>Nudge me if my streak is at risk</span>
        <button
          type="button"
          data-testid="goal-nudge"
          aria-pressed={nudge ? 'true' : 'false'}
          aria-label="Streak reminders"
          onClick={() => onNudge(!nudge)}
          style={css({ width: 54, height: 32, borderRadius: 999, border: 'none', padding: 3, cursor: 'pointer', display: 'flex', background: nudge ? COLOR.ink : 'rgba(18,18,18,0.18)', justifyContent: nudge ? 'flex-end' : 'flex-start' })}
        >
          <span style={css({ width: 26, height: 26, borderRadius: '50%', display: 'block', background: nudge ? COLOR.sun : COLOR.white })} />
        </button>
      </div>

      <div style={css({ marginTop: 'auto' })}>
        <CircleButton label="That's my goal" onClick={onNext} circle={COLOR.tangerine} testId="goal-next" />
      </div>
    </Frame>
  );
}

// ---- 6. Your path ----

const PATH_TONE: Tone = { backBg: 'rgba(18,18,18,0.1)', stroke: COLOR.ink, track: 'rgba(18,18,18,0.15)', fill: COLOR.ink };

/** The blue pot every stage card stands its flower in. */
function Pot() {
  return (
    <>
      <path d="M30 92 H90 L84 118 H36 Z" fill={COLOR.cobalt} stroke={COLOR.ink} stroke-width="3" stroke-linejoin="round" />
      <rect x="26" y="84" width="68" height="12" rx="4" fill={COLOR.cobalt} stroke={COLOR.ink} stroke-width="3" />
    </>
  );
}

/** A seed in its pot: how the flower looks before anything has grown. */
export function Seed({ size = 76 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="80" rx="12" ry="9" fill="#C98A4B" stroke={COLOR.ink} stroke-width="2.5" />
      <Pot />
    </svg>
  );
}

function Sprout() {
  return (
    <svg width="76" height="76" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M60 84 V54" stroke={COLOR.ink} stroke-width="3" stroke-linecap="round" />
      <path d="M60 72 C51 62 41 64 39 71 C48 76 55 76 60 72Z" fill={COLOR.leaf} stroke={COLOR.ink} stroke-width="2.5" />
      <g transform="translate(32 8) scale(0.4667)">
        <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5">
          <circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" />
        </g>
        <g fill={COLOR.tangerine}>
          <circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /><circle cx="60" cy="60" r="31" />
        </g>
        <circle cx="49" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="50.5" cy="57" r="3.6" fill={COLOR.ink} />
        <circle cx="71" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="72.5" cy="57" r="3.6" fill={COLOR.ink} />
        <path d="M51 70 Q60 78 69 70" stroke={COLOR.ink} stroke-width="2.6" fill="none" stroke-linecap="round" />
        <circle cx="41" cy="69" r="4" fill={COLOR.pink} /><circle cx="79" cy="69" r="4" fill={COLOR.pink} />
      </g>
      <Pot />
    </svg>
  );
}

const BLOOM_PETALS = [
  [86, 36], [78.4, 54.4], [60, 62], [41.6, 54.4], [34, 36], [41.6, 17.6], [60, 10], [78.4, 17.6],
] as const;

function Bloom() {
  return (
    <svg width="96" height="96" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M60 84 V60" stroke={COLOR.ink} stroke-width="3" stroke-linecap="round" />
      <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5">{BLOOM_PETALS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="15" />)}</g>
      <g fill={COLOR.lilac}>{BLOOM_PETALS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="15" />)}</g>
      <circle cx="60" cy="36" r="22" fill={COLOR.sun} stroke={COLOR.ink} stroke-width="3" />
      <path d="M50 32 Q54 27 58 32 M62 32 Q66 27 70 32" stroke={COLOR.ink} stroke-width="2.4" fill="none" stroke-linecap="round" />
      <path d="M51 41 Q60 51 69 41 Z" fill={COLOR.ink} />
      <Pot />
    </svg>
  );
}

interface StageProps {
  label: string;
  pct: number;
  caption: string;
  background: string;
  flex?: number;
  shift: number;
  big?: boolean;
  art: ComponentChildren;
  testId: string;
}

function StageCard({ label, pct, caption, background, flex = 1, shift, big, art, testId }: StageProps) {
  return (
    <div data-testid={testId} style={css({ flex, display: 'flex', flexDirection: 'column', alignItems: 'center', background, border: `2px solid ${COLOR.ink}`, borderRadius: 24, padding: '10px 6px 12px', transform: shift ? `translateY(${shift}px)` : undefined })}>
      <span style={css({ fontSize: 11, fontWeight: 700, letterSpacing: '0.4px', textTransform: 'uppercase' })}>{label}</span>
      {art}
      <span style={css({ fontFamily: FONT.display, fontSize: big ? 26 : 20, fontWeight: 700, letterSpacing: '-0.6px', lineHeight: 1 })}>{pct}%</span>
      <span style={css({ fontSize: 11, textAlign: 'center', lineHeight: 1.25, marginTop: 3 })}>{caption}</span>
    </div>
  );
}

const chip = css({ fontSize: 12, fontWeight: 600, background: 'rgba(255,255,255,0.55)', borderRadius: 999, padding: '6px 11px' });

export function PathCard({ language, levelId, minutes, now, onBack, onNext, nextLabel = 'Save my plan' }: { language: Language; levelId: string; minutes: number; now: number; onBack: () => void; onNext: () => void; nextLabel?: string }) {
  const est = project(LEVEL_START_HOURS[levelId] ?? 0, minutes, now);
  const name = LANGUAGE_INFO[language].name;
  // Time to the first levels is real: the first hour counts in 15-minute steps.
  const tonight = levelInfo(minutes * 60).level;
  return (
    <Frame background={COLOR.tangerine} testId="card-path">
      <TopBar step={6} onBack={onBack} tone={PATH_TONE} />
      <h1 className="e1" style={css({ margin: '18px 0 0', fontFamily: FONT.display, fontWeight: 600, fontSize: 33, lineHeight: 1.06, letterSpacing: '-1px' })}>
        Watch this flower <span style={css({ display: 'inline-block', background: COLOR.ink, color: COLOR.sun, borderRadius: 999, padding: '0 14px 3px' })}>grow</span> with your {name}
      </h1>
      <p className="e2" style={css({ margin: '8px 0 0', fontSize: 14 })}>At {minutes} min a day, here's how much of an episode you'll follow.</p>
      <div className="e3" style={css({ display: 'flex', alignItems: 'flex-end', gap: 8, marginTop: 30 })}>
        <StageCard testId="path-today" label="Today" pct={est.todayPct} caption="Single words" background={COLOR.cream} shift={8} art={<Seed />} />
        <StageCard testId="path-mid" label={est.midLabel} pct={est.midPct} caption="Simple scenes" background={COLOR.sun} shift={0} art={<Sprout />} />
        <StageCard testId="path-end" label={est.endMonth} pct={est.endPct} caption={`${est.endPct}% of an episode`} background={COLOR.lilac} flex={1.25} shift={-14} big art={<Bloom />} />
      </div>
      <div className="e4" role="group" aria-label="What to expect" style={css({ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 18 })}>
        <span data-testid="path-level" style={chip}>Level {tonight} by tonight</span>
        <span style={chip}>100 words in week 1</span>
        <span style={chip}>An estimate</span>
      </div>
      <div style={css({ marginTop: 'auto' })}>
        <CircleButton label={nextLabel} onClick={onNext} circle={COLOR.sun} testId="path-finish" />
      </div>
    </Frame>
  );
}

// ---- 7. Sign up (switched off until accounts exist, see ACCOUNTS_ENABLED) ----

const G_LOGO = (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export function SignUpCard({ languageName, minutes, mode, onMode, onContinue }: { languageName: string; minutes: number; mode: 'up' | 'in'; onMode: (mode: 'up' | 'in') => void; onContinue: (method: 'google' | 'email') => void }) {
  const up = mode === 'up';
  return (
    <section data-testid="card-signup" className="on-dark" style={css({ width: 360, height: 600, boxSizing: 'border-box', background: COLOR.cobalt, color: COLOR.white, borderRadius: 32, padding: '30px 22px 22px', display: 'flex', flexDirection: 'column', fontFamily: FONT.body, overflow: 'hidden', position: 'relative' })}>
      <h1 style={css({ margin: 0, fontFamily: FONT.display, fontWeight: 600, fontSize: 40, lineHeight: 1.04, letterSpacing: '-1.3px' })}>
        {up ? 'Save your' : 'Welcome'}{' '}
        <span style={css({ display: 'inline-flex', alignItems: 'center', gap: 8, verticalAlign: 'middle', background: COLOR.sun, color: COLOR.ink, borderRadius: 999, padding: '4px 6px 4px 16px', fontFamily: FONT.body, fontSize: 16, fontWeight: 600, letterSpacing: 0, margin: '0 2px 6px' })}>
          {up ? 'plan' : 'back'}
          <span style={css({ width: 30, height: 30, borderRadius: '50%', background: COLOR.ink, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' })}>
            <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">
              <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="2.4"><circle cx="11" cy="5.6" r="4.6" /><circle cx="16.4" cy="11" r="4.6" /><circle cx="11" cy="16.4" r="4.6" /><circle cx="5.6" cy="11" r="4.6" /></g>
              <g fill={COLOR.tangerine}><circle cx="11" cy="5.6" r="4.6" /><circle cx="16.4" cy="11" r="4.6" /><circle cx="11" cy="16.4" r="4.6" /><circle cx="5.6" cy="11" r="4.6" /><circle cx="11" cy="11" r="5" /></g>
            </svg>
          </span>
        </span>
        <br />
        {up ? 'and start watching' : 'to your flower'}
      </h1>
      <p style={css({ margin: '12px 0 0', fontSize: 15, lineHeight: 1.45, maxWidth: 290 })}>
        {up ? 'A free account keeps your streak, words and flower safe, on any computer.' : 'Sign in and pick up your streak right where you left it.'}
      </p>
      <svg width="230" height="200" viewBox="0 0 230 200" role="img" aria-label="Your flower holding a card with your plan" style={css({ display: 'block', margin: '8px auto 0' })}>
        <g fill={COLOR.lilac}><circle cx="60" cy="110" r="38" /><circle cx="90" cy="80" r="38" /><circle cx="120" cy="110" r="38" /><circle cx="90" cy="140" r="38" /></g>
        <path d="M115 196 V150" stroke={COLOR.ink} stroke-width="4" stroke-linecap="round" />
        <path d="M115 178 C105 166 93 168 90 176 C100 183 109 183 115 178Z" fill={COLOR.leaf} stroke={COLOR.ink} stroke-width="2.5" stroke-linejoin="round" />
        <g transform="translate(55 30)">
          <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5"><circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /></g>
          <g fill={COLOR.tangerine}><circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /><circle cx="60" cy="60" r="31" /></g>
          <circle cx="49" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="50.5" cy="57" r="3.6" fill={COLOR.ink} />
          <circle cx="71" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="72.5" cy="57" r="3.6" fill={COLOR.ink} />
          <path d="M51 70 Q60 78 69 70" stroke={COLOR.ink} stroke-width="2.6" fill="none" stroke-linecap="round" />
          <circle cx="41" cy="69" r="4" fill={COLOR.pink} /><circle cx="79" cy="69" r="4" fill={COLOR.pink} />
          <g transform="rotate(-12 64 20)"><ellipse cx="64" cy="20" rx="30" ry="11" fill={COLOR.ink} /><circle cx="67" cy="8" r="4" fill={COLOR.ink} /></g>
        </g>
        <g transform="translate(150 96) rotate(8)">
          <rect x="0" y="0" width="74" height="54" rx="12" fill={COLOR.cream} stroke={COLOR.ink} stroke-width="2.5" />
          <text x="10" y="21" font-family="Bricolage Grotesque, sans-serif" font-size="13" font-weight="700" fill={COLOR.ink}>{languageName}</text>
          <text x="10" y="39" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill={COLOR.ink}>{minutes} min a day</text>
        </g>
        <circle cx="150" cy="104" r="8" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="2.5" />
        <path d="M200 22 C201 30 204 33 212 34 C204 35 201 38 200 46 C199 38 196 35 188 34 C196 33 199 30 200 22Z" fill={COLOR.sun} stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
      </svg>
      <div style={css({ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 })}>
        <CircleButton label="Continue with Google" onClick={() => onContinue('google')} circle={COLOR.white} icon={G_LOGO} testId="signup-google" />
        <button type="button" className="b" data-testid="signup-email" onClick={() => onContinue('email')} style={css({ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 52, boxSizing: 'border-box', borderRadius: 999, border: '2px solid rgba(255,255,255,0.6)', background: 'transparent', color: COLOR.white, fontFamily: FONT.body, fontSize: 15, fontWeight: 600, cursor: 'pointer' })}>
          Continue with email
        </button>
        <p style={css({ margin: '2px 0 0', textAlign: 'center', fontSize: 14 })}>
          {up ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" data-testid="signup-switch" onClick={() => onMode(up ? 'in' : 'up')} style={css({ border: 'none', background: 'transparent', padding: '10px 2px', fontFamily: FONT.body, fontSize: 14, fontWeight: 700, color: COLOR.white, textDecoration: 'underline', cursor: 'pointer' })}>
            {up ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <p style={css({ margin: 0, textAlign: 'center', fontSize: 11, opacity: 0.8 })}>By continuing you agree to the Terms and Privacy Policy.</p>
      </div>
    </section>
  );
}

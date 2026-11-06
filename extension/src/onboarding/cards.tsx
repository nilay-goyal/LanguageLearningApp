// The five onboarding cards, recreated from design/handoff/screens/V5*.dc.html. Sizes, colours and copy are
// the design's. Each card is 360 x 600 and receives what it needs; the page above keeps the answers.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { ChevronsIcon, COLOR, css, Dots, FONT, PillButton } from '../ui';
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

/** Back button, a progress bar and "n/5". */
function TopBar({ step, onBack, tone = LIGHT_ON_COLOUR }: { step: number; onBack: () => void; tone?: Tone }) {
  return (
    <div style={css({ display: 'flex', alignItems: 'center', gap: 16, position: 'relative' })}>
      <button
        type="button"
        aria-label="Back"
        onClick={onBack}
        style={css({ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: tone.backBg, border: 'none', padding: 0, cursor: 'pointer' })}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M11 4L6 9l5 5" stroke={tone.stroke} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div role="img" aria-label={`Step ${step} of 5`} style={css({ flex: 1, height: 8, borderRadius: 4, background: tone.track, overflow: 'hidden' })}>
        <div style={css({ width: `${step * 20}%`, height: '100%', background: tone.fill, borderRadius: 4 })} />
      </div>
      <span style={css({ fontSize: 13, fontWeight: 500 })}>{step}/5</span>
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
        <Dots count={5} index={0} />
        <PillButton label="Let's go" onClick={onNext} testId="hook-next" />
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
  /** Only French can be picked for now. */
  available: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'fr', native: 'Français', en: 'French', width: 'calc(50% - 4px)', available: true },
  { code: 'es', native: 'Español', en: 'Spanish', width: 'calc(50% - 4px)', available: false },
  { code: 'ja', native: '日本語', en: 'Japanese', width: 'calc(38% - 4px)', available: false },
  { code: 'it', native: 'Italiano', en: 'Italian', width: 'calc(62% - 4px)', available: false },
  { code: 'ko', native: '한국어', en: 'Korean', width: 'calc(62% - 4px)', available: false },
  { code: 'de', native: 'Deutsch', en: 'German', width: 'calc(38% - 4px)', available: false },
  { code: 'pt', native: 'Português', en: 'Portuguese', width: 'calc(50% - 4px)', available: false },
  { code: 'hi', native: 'हिन्दी', en: 'Hindi', width: 'calc(50% - 4px)', available: false },
];

const BLUE_TONE: Tone = { backBg: 'rgba(255,255,255,0.14)', stroke: COLOR.white, track: 'rgba(255,255,255,0.2)', fill: COLOR.sun };

export function LanguageCard({ onBack, onNext, onInterest }: { onBack: () => void; onNext: () => void; onInterest: (code: string) => void }) {
  const [noted, setNoted] = useState<string | null>(null);
  const chosen = LANGUAGES[0]!;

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
          const picked = l.available;
          return (
            <button
              key={l.code}
              type="button"
              data-testid={`lang-${l.code}`}
              aria-pressed={l.available ? 'true' : 'false'}
              aria-label={l.available ? undefined : `${l.en}, coming soon. Tap to be told when it's ready`}
              onClick={() => {
                if (!l.available) {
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
                cursor: l.available ? 'default' : 'pointer',
                textAlign: 'left',
                position: 'relative',
                border: 'none',
                ...(picked
                  ? { background: COLOR.sun, color: COLOR.ink, transform: 'rotate(-2deg)' }
                  : { background: 'rgba(255,255,255,0.12)', color: COLOR.white, opacity: 0.55 }),
              })}
            >
              <span lang={l.code} style={css({ fontFamily: FONT.display, fontSize: 19, fontWeight: 600, letterSpacing: '-0.4px', lineHeight: 1.1 })}>{l.native}</span>
              <span style={css({ fontSize: 12, opacity: 0.75 })}>{l.en}</span>
              {!l.available && (
                <span style={css({ position: 'absolute', bottom: 9, right: 8, fontSize: 9, fontWeight: 700, borderRadius: 999, padding: '2px 6px', background: 'rgba(255,255,255,0.25)', color: COLOR.white })}>Soon</span>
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
        <PillButton label={`Learn ${chosen.en}`} onClick={onNext} background={COLOR.white} color={COLOR.ink} icon={<ChevronsIcon color={COLOR.ink} />} testId="language-next" />
      </div>
    </Frame>
  );
}

// ---- 3. Level ----

export interface LevelOption {
  id: string;
  label: string;
  sub: string;
  mix: string;
  color: string;
}

export const LEVELS: LevelOption[] = [
  { id: 'none', label: 'Nothing yet', sub: 'Bonjour is about it', mix: '5% French', color: COLOR.coral },
  { id: 'few', label: 'A few words', sub: 'I could order a croissant', mix: '15%', color: COLOR.tangerine },
  { id: 'basic', label: 'Basic conversations', sub: 'I get by on holiday', mix: '30%', color: COLOR.sun },
  { id: 'shows', label: 'I follow some shows', sub: 'With subtitles, mostly', mix: '50%', color: COLOR.cobalt },
];

export function LevelCard({ picked, onPick, onBack, onNext }: { picked: string; onPick: (id: string) => void; onBack: () => void; onNext: () => void }) {
  return (
    <Frame background={COLOR.lilac} testId="card-level">
      <TopBar step={3} onBack={onBack} />
      <h1 style={css({ margin: '20px 0 6px', fontFamily: FONT.display, fontWeight: 600, fontSize: 32, lineHeight: 1.05, letterSpacing: '-1px' })}>How much French do you know?</h1>
      <p style={css({ margin: '0 0 14px', fontSize: 14, lineHeight: 1.4 })}>We'll set how many words turn French. You can change it anytime.</p>

      <div style={css({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        {LEVELS.map((o) => {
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
        <PillButton label="Continue" onClick={onNext} testId="level-next" />
      </div>
    </Frame>
  );
}

// ---- 4. Goal ----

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
      <TopBar step={4} onBack={onBack} />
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
                aria-label={`${f.minutes} minutes a day, ${f.label}`}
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
        <PillButton label="That's my goal" onClick={onNext} testId="goal-next" />
      </div>
    </Frame>
  );
}

// ---- 5. Path ----

const PATH_TONE: Tone = { backBg: 'rgba(18,18,18,0.1)', stroke: COLOR.ink, track: 'rgba(18,18,18,0.15)', fill: COLOR.ink };
const S = 0.82;
const p2 = (n: number) => Math.round(n * S * 100) / 100;

function Sticker({ background, rotate, week, title, position }: { background: string; rotate: number; week: string; title: string; position: Record<string, number> }) {
  return (
    <div style={css({ position: 'absolute', ...position, transform: `rotate(${rotate}deg)`, background, border: `${p2(2)}px solid ${COLOR.ink}`, borderRadius: p2(22), padding: `${p2(10)}px ${p2(16)}px` })}>
      <div style={css({ fontSize: p2(11), fontWeight: 600, opacity: 0.6, textTransform: 'uppercase', letterSpacing: `${p2(0.6)}px` })}>{week}</div>
      <div style={css({ fontFamily: FONT.display, fontSize: p2(19), fontWeight: 700 })}>{title}</div>
    </div>
  );
}

export function PathCard({ levelId, minutes, now, onBack, onFinish }: { levelId: string; minutes: number; now: number; onBack: () => void; onFinish: () => void }) {
  const est = project(LEVEL_START_HOURS[levelId] ?? 0, minutes, now);
  return (
    <Frame background={COLOR.tangerine} testId="card-path">
      <TopBar step={5} onBack={onBack} tone={PATH_TONE} />
      <p style={css({ margin: '18px 0 6px', fontSize: 12, fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase' })}>Your path</p>
      <h1 style={css({ margin: 0, fontFamily: FONT.display, fontWeight: 600, fontSize: 29, lineHeight: 1.08, letterSpacing: '-0.8px' })}>
        At {minutes} min a day, you'll follow about{' '}
        <span data-testid="path-pct" style={css({ background: COLOR.ink, color: COLOR.sun, borderRadius: 14, padding: '0 10px' })}>{est.endPct}%</span> of an episode by {est.endLabel}.
      </h1>

      <svg width="316" height="189" viewBox="0 0 384 230" role="img" aria-label={`Projected understanding rising from ${est.todayPct} percent today to ${est.endPct} percent by ${est.endLabel}`} style={css({ margin: '12px 0 0' })}>
        <path d="M14 200 H370" stroke={COLOR.ink} stroke-opacity="0.25" stroke-width="1.5" stroke-dasharray="4 6" />
        <path d="M20 186 C100 180 170 136 230 102 S320 68 340 62" stroke={COLOR.ink} stroke-width="4" fill="none" stroke-linecap="round" />
        <circle cx="20" cy="186" r="8" fill={COLOR.white} stroke={COLOR.ink} stroke-width="3" />
        <circle cx="160" cy="146" r="5" fill={COLOR.ink} /><circle cx="252" cy="92" r="5" fill={COLOR.ink} />
        <text x="20" y="222" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill={COLOR.ink}>Today · {est.todayPct}%</text>
        <text x="150" y="222" font-family="Inter, sans-serif" font-size="12" fill={COLOR.ink} fill-opacity="0.7">{est.tickLabels[0]}</text>
        <text x="244" y="222" font-family="Inter, sans-serif" font-size="12" fill={COLOR.ink} fill-opacity="0.7">{est.tickLabels[1]}</text>
        <g transform="translate(0 62)">
          <g fill={COLOR.sun} stroke={COLOR.ink} stroke-width="2.5">
            <circle cx="356" cy="-14" r="15" /><circle cx="348" cy="0" r="15" /><circle cx="332" cy="0" r="15" /><circle cx="324" cy="-14" r="15" /><circle cx="332" cy="-28" r="15" /><circle cx="348" cy="-28" r="15" />
          </g>
          <circle cx="340" cy="-14" r="18" fill={COLOR.sun} />
          <path d="M332 -17 Q335 -21 338 -17 M342 -17 Q345 -21 348 -17" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" />
          <path d="M334 -9 Q340 -2 346 -9" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" />
        </g>
        <path d="M296 6 C297 13 300 16 307 17 C300 18 297 21 296 28 C295 21 292 18 285 17 C292 16 295 13 296 6Z" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
        <path d="M372 92 C373 97 375 99 380 100 C375 101 373 103 372 108 C371 103 369 101 364 100 C369 99 371 97 372 92Z" fill={COLOR.ink} />
      </svg>

      <p style={css({ margin: '6px 0 0', fontSize: 12, opacity: 0.75 })}>An estimate from your answers. It updates as you watch.</p>

      <div style={css({ marginTop: 12, height: 124 })}>
        <div role="group" aria-label="Milestones" style={css({ position: 'relative', height: p2(150), width: p2(384) })}>
          <Sticker background={COLOR.white} rotate={-4} week="Week 1" title="Your first 100 words" position={{ left: 0, top: 0 }} />
          <Sticker background={COLOR.sun} rotate={3} week="Month 1" title="A whole scene, no help" position={{ right: 0, top: p2(46) }} />
          <Sticker background={COLOR.lilac} rotate={-1.5} week="Month 3" title="Laughing at the jokes" position={{ left: p2(22), top: p2(96) }} />
        </div>
      </div>

      <div style={css({ marginTop: 'auto' })}>
        <PillButton label="I'm in, pick my first show" onClick={onFinish} testId="path-finish" />
      </div>
    </Frame>
  );
}

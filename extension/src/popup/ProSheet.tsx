// The Pro sheet (V9ProSheet.dc.html) and the "Add a language" card (V8AddLanguage.dc.html). The paid plan arrives
// with accounts in Phase 6, so both are built but only reachable when ACCOUNTS_ENABLED is on. The price is the
// design's "[price]" until it is set.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { LANGUAGES, TopBar } from '../onboarding/cards';
import { CircleButton, COLOR, css, FONT } from '../ui';

/** The price as shown on the sheet. The design leaves it as a placeholder until it is set. */
export const PRO_PRICE = '[price]';

const FEATURES: [string, string][] = [
  ['Several languages at once', 'French and Spanish side by side, each with its own flower'],
  ['Unlimited saved words', 'Free keeps your last 50'],
  ['5 streak freezes', 'Free holds 2'],
  ['Every wardrobe item', 'Crown and headphones included'],
];

const tick = (
  <span style={css({ width: 22, height: 22, flex: 'none', borderRadius: '50%', background: COLOR.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 })}>
    <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 6.2l2.3 2.3 4.7-5" stroke={COLOR.sun} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </span>
);

export function ProSheet({ onClose, onStart, onSwitch }: { onClose: () => void; onStart: () => void | Promise<void>; onSwitch: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div style={css({ position: 'absolute', inset: 0 })}>
      <div aria-hidden="true" onClick={onClose} style={css({ position: 'absolute', inset: 0, background: 'rgba(18,18,18,0.55)' })} />
      <div ref={ref} role="dialog" aria-label="Pro" data-testid="pro-sheet" tabIndex={-1} style={css({ position: 'absolute', left: 0, right: 0, bottom: 0, top: 56, background: COLOR.sun, borderRadius: '28px 28px 24px 24px', padding: '14px 20px 18px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', color: COLOR.ink, fontFamily: FONT.body, outline: 'none' })}>
        <div style={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}>
          <svg width="64" height="64" viewBox="0 0 128 128" aria-hidden="true">
            <g transform="translate(4 14)">
              <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5"><circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /></g>
              <g fill={COLOR.tangerine}><circle cx="60" cy="32" r="26" /><circle cx="88" cy="60" r="26" /><circle cx="60" cy="88" r="26" /><circle cx="32" cy="60" r="26" /><circle cx="60" cy="60" r="31" /></g>
              <circle cx="49" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="50.5" cy="57" r="3.6" fill={COLOR.ink} />
              <circle cx="71" cy="56" r="7.5" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" /><circle cx="72.5" cy="57" r="3.6" fill={COLOR.ink} />
              <path d="M51 70 Q60 78 69 70" stroke={COLOR.ink} stroke-width="2.6" fill="none" stroke-linecap="round" />
              <circle cx="41" cy="69" r="4" fill={COLOR.pink} /><circle cx="79" cy="69" r="4" fill={COLOR.pink} />
            </g>
            <g transform="translate(-2 6)">
              <path d="M40 30 L44 6 L56 20 L64 0 L72 20 L84 6 L88 30 Z" fill={COLOR.sun} stroke={COLOR.ink} stroke-width="3" stroke-linejoin="round" />
              <circle cx="64" cy="24" r="4" fill={COLOR.coral} stroke={COLOR.ink} stroke-width="2" />
            </g>
          </svg>
          <button type="button" className="b" aria-label="Close" data-testid="pro-close" onClick={onClose} style={css({ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(18,18,18,0.08)', border: 'none', cursor: 'pointer' })}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke={COLOR.ink} stroke-width="2" stroke-linecap="round" /></svg>
          </button>
        </div>
        <h2 style={css({ margin: '8px 0 0', fontFamily: FONT.display, fontSize: 30, fontWeight: 600, lineHeight: 1.06, letterSpacing: '-1px' })}>
          Learn more than one language with <span style={css({ display: 'inline-block', background: COLOR.ink, color: COLOR.sun, borderRadius: 999, padding: '0 14px 3px' })}>Pro</span>
        </h2>
        <ul style={css({ listStyle: 'none', margin: '16px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 })}>
          {FEATURES.map(([title, sub]) => (
            <li key={title} style={css({ display: 'flex', gap: 10, alignItems: 'flex-start' })}>
              {tick}
              <span><b style={css({ fontSize: 14 })}>{title}</b><br /><span style={css({ fontSize: 12, opacity: 0.75 })}>{sub}</span></span>
            </li>
          ))}
        </ul>
        <div style={css({ marginTop: 'auto' })}>
          <p style={css({ margin: '0 0 8px', textAlign: 'center', fontSize: 13 })}><b>7 days free</b>, then {PRO_PRICE} a month. Cancel any time.</p>
          <CircleButton label="Start my free week" onClick={onStart} circle={COLOR.sun} testId="pro-start" />
          <button type="button" className="b" data-testid="pro-switch" onClick={onSwitch} style={css({ marginTop: 2, minHeight: 44, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, color: COLOR.ink, background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: FONT.body })}>
            Switch languages on the free plan instead
          </button>
        </div>
      </div>
    </div>
  );
}

const BLUE_TONE = { backBg: 'rgba(255,255,255,0.14)', stroke: COLOR.white, track: 'rgba(255,255,255,0.2)', fill: COLOR.sun };

/**
 * Step 1 of adding a language (Pro) or of moving to a different one (free): pick it from the whole list. The one
 * already being learned is dashed and can't be picked, and languages that aren't ready are greyed out and say "Soon".
 */
export function AddLanguage({ mode = 'add', learning, picked, onPick, onBack, onNext }: { mode?: 'add' | 'switch'; learning: string[]; picked: string; onPick: (code: string) => void; onBack: () => void; onNext: () => void }) {
  const chosen = LANGUAGES.find((l) => l.code === picked);
  const adding = mode === 'add';
  return (
    <section data-testid="add-language" className="on-dark" style={css({ position: 'absolute', inset: 0, boxSizing: 'border-box', background: COLOR.cobalt, color: COLOR.white, borderRadius: 24, padding: 22, display: 'flex', flexDirection: 'column', fontFamily: FONT.body, overflow: 'hidden' })}>
      <TopBar step={1} total={2} onBack={onBack} tone={BLUE_TONE} />
      <h1 style={css({ margin: '20px 0 6px', fontFamily: FONT.display, fontWeight: 600, fontSize: 32, lineHeight: 1.05, letterSpacing: '-1px' })}>{adding ? 'Add a language' : 'Switch language'}</h1>
      <p style={css({ margin: '0 0 14px', fontSize: 14, lineHeight: 1.4 })}>{adding ? 'Your goal and streak stay as they are. The new language gets its own flower.' : 'Your level, words and flower for the language you leave are saved.'}</p>
      <div role="group" aria-label="Languages" style={css({ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 })}>
        {LANGUAGES.map((l) => {
          const already = learning.includes(l.code);
          const sel = l.code === picked;
          const unavailable = !l.available && !already;
          return (
            <button
              key={l.code}
              type="button"
              className="b"
              data-testid={`add-${l.code}`}
              aria-pressed={sel ? 'true' : 'false'}
              aria-disabled={already || unavailable ? 'true' : undefined}
              onClick={() => {
                if (!already && !unavailable) onPick(l.code);
              }}
              style={css({ minHeight: 56, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 1, padding: '8px 14px', borderRadius: 22, fontFamily: FONT.body, textAlign: 'left', cursor: already || unavailable ? 'default' : 'pointer', ...(sel ? { background: COLOR.sun, color: COLOR.ink, border: 'none', transform: 'rotate(-2deg)' } : already ? { background: 'transparent', color: COLOR.white, border: '2px dashed rgba(255,255,255,0.45)' } : { background: 'rgba(255,255,255,0.12)', color: COLOR.white, border: 'none', ...(unavailable ? { opacity: 0.55 } : {}) }) })}
            >
              <span lang={l.code} style={css({ fontFamily: FONT.display, fontSize: 19, fontWeight: 600, letterSpacing: '-0.4px', lineHeight: 1.1 })}>{l.native}</span>
              <span style={css({ fontSize: 12, opacity: 0.8 })}>{already ? 'Already learning' : unavailable ? `${l.en} · Soon` : l.en}</span>
            </button>
          );
        })}
      </div>
      <div style={css({ marginTop: 'auto' })}>
        <CircleButton label={`${adding ? 'Add' : 'Switch to'} ${chosen?.en ?? ''}`} onClick={onNext} circle={COLOR.sun} disabled={!chosen} testId="add-next" />
      </div>
    </section>
  );
}

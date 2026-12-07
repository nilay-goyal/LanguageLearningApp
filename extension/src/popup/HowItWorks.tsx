// The "How it works" pop-up (V18_08_HowItWorks.dc.html): shown once over Home after onboarding, and again from Settings, Help.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { ChevronsIcon, COLOR, css, FONT } from '../ui';

function Step({ n, color, title, children, flame }: { n: number; color: string; title: string; children: preact.ComponentChildren; flame?: boolean }) {
  return (
    <li style={css({ display: 'flex', gap: 14, alignItems: 'flex-start' })}>
      {flame ? (
        <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" style={css({ flex: 'none' })}>
          <circle cx="22" cy="22" r="20" fill={COLOR.sun} stroke={COLOR.ink} stroke-width="2" />
          <path d="M22 9C24 15 31 18 31 26C31 31 27 35 22 35C17 35 13 31 13 26C13 22 15 20 17 18C17 22 19 24 21 24C19 19 20 13 22 9Z" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
        </svg>
      ) : (
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" style={css({ flex: 'none' })}>
        <g fill={color} stroke={COLOR.ink} stroke-width="2"><circle cx="22" cy="11" r="10" /><circle cx="33" cy="22" r="10" /><circle cx="22" cy="33" r="10" /><circle cx="11" cy="22" r="10" /></g>
        <circle cx="22" cy="22" r="12" fill={color} />
        <text x="22" y="28" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-size="17" font-weight="700" fill={COLOR.ink}>{n}</text>
      </svg>
      )}
      <div>
        <div style={css({ fontFamily: FONT.display, fontSize: 19, fontWeight: 700, letterSpacing: '-0.3px' })}>{title}</div>
        <div style={css({ fontSize: 14, lineHeight: 1.4, marginTop: 2, opacity: 0.8 })}>{children}</div>
      </div>
    </li>
  );
}

export function HowItWorks({ onOpen, onClose, language, serviceNames, firstService }: { onOpen: () => void; onClose: () => void; language: string; serviceNames: string; firstService: string }) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // The dialog itself takes focus when it opens (so screen readers read it, and no button shows a ring), and
  // Escape closes it. Both are set up before the first paint, so a key pressed the instant it appears is not missed.
  useLayoutEffect(() => {
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div style={css({ position: 'absolute', inset: 0 })}>
      <div aria-hidden="true" style={css({ position: 'absolute', inset: 0, background: 'rgba(18,18,18,0.55)' })} />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hiw-title"
        data-testid="how-dialog"
        tabIndex={-1}
        style={css({ position: 'absolute', left: 12, right: 12, top: 62, bottom: 12, background: COLOR.cream, border: `2px solid ${COLOR.ink}`, borderRadius: 32, padding: '34px 22px 20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', color: COLOR.ink, outline: 'none' })}
      >
        <svg width="110" height="94" viewBox="0 80 202 174" role="img" aria-label="A TV with a caption" style={css({ display: 'block', margin: '-14px auto 8px' })}>
          <rect x="6" y="88" width="190" height="130" rx="24" fill={COLOR.white} stroke={COLOR.ink} stroke-width="3" />
          <rect x="20" y="102" width="162" height="102" rx="14" fill={COLOR.ink} />
          <text x="101" y="158" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="500" fill={COLOR.white}>
            I think we <tspan fill={COLOR.sun} text-decoration="underline">raté</tspan> the train.
          </text>
          <path d="M56 218 L44 248 M146 218 L158 248 M34 248 H56 M146 248 H168" stroke={COLOR.ink} stroke-width="3" stroke-linecap="round" />
        </svg>

        <h2 id="hiw-title" style={css({ margin: 0, textAlign: 'center', fontFamily: FONT.display, fontSize: 30, fontWeight: 600, lineHeight: 1.05, letterSpacing: '-1px' })}>How it works</h2>
        <p style={css({ margin: '6px 0 0', textAlign: 'center', fontSize: 14, opacity: 0.7 })}>Three things, then you're set.</p>

        <ol style={css({ listStyle: 'none', margin: '22px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 18, position: 'relative' })}>
          <Step n={1} color={COLOR.sun} flame title={`Open any show on ${serviceNames}`}>Learning turns on by itself. Nothing to set up.</Step>
          <Step n={2} color={COLOR.lilac} title="Watch like normal">
            Hover a{' '}
            <span lang={language} style={css({ color: COLOR.ink, background: COLOR.lilac, borderRadius: 6, padding: '0 4px', fontWeight: 600 })}>coloured</span> word for its meaning. Hold{' '}
            <span style={css({ display: 'inline-block', border: `1.5px solid ${COLOR.ink}`, borderRadius: 5, padding: '0 5px', fontSize: 12, fontWeight: 700, lineHeight: '18px' })}>E</span> for the full line in English.
          </Step>
          <Step n={3} color={COLOR.tangerine} title="Keep your streak">Hit your daily minutes. Your words and level grow on their own.</Step>
        </ol>

        <button
          type="button"
          data-testid="how-open"
          onClick={onOpen}
          style={css({ marginTop: 'auto', height: 56, boxSizing: 'border-box', borderRadius: 999, background: COLOR.ink, color: COLOR.white, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', fontFamily: FONT.body, fontSize: 16, fontWeight: 500, cursor: 'pointer' })}
        >
          Got it, open {firstService}
          <ChevronsIcon />
        </button>
        <button
          type="button"
          data-testid="how-later"
          onClick={onClose}
          style={css({ marginTop: 4, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.body, fontSize: 14, fontWeight: 600, color: COLOR.ink, background: 'transparent', border: 'none', cursor: 'pointer' })}
        >
          Maybe later
        </button>
      </div>
    </div>
  );
}

// A milestone celebration (V18_13_Milestone.dc.html): 100 words saved, 7 days in a row, or a new level. It takes
// over the popup once, the next time it opens after the milestone happened.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { MilestoneCopy } from '../progress';
import { CircleButton, COLOR, css, FONT } from '../ui';

const BACKGROUND: Record<MilestoneCopy['tone'], string> = { sun: COLOR.sun, tangerine: COLOR.tangerine, lilac: COLOR.lilac };

export function Milestone({ copy, onClose }: { copy: MilestoneCopy; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const [copied, setCopied] = useState(false);
  useLayoutEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Share puts one line on the clipboard. Nothing is sent anywhere.
  const share = async () => {
    try {
      await navigator.clipboard.writeText(copy.share);
      setCopied(true);
    } catch {
      // The clipboard can be refused; the button just stays as it was.
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="milestone-title"
      data-testid="milestone"
      tabIndex={-1}
      style={css({ position: 'absolute', inset: 0, zIndex: 6, boxSizing: 'border-box', borderRadius: 0, overflow: 'hidden', fontFamily: FONT.body, background: BACKGROUND[copy.tone], color: COLOR.ink, display: 'flex', flexDirection: 'column', padding: 22, outline: 'none' })}
    >
      <div style={css({ display: 'flex', justifyContent: 'flex-end' })}>
        <button type="button" className="b" aria-label="Close" data-testid="milestone-close" onClick={onClose} style={css({ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(18,18,18,0.08)', border: 'none', cursor: 'pointer' })}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke={COLOR.ink} stroke-width="2" stroke-linecap="round" /></svg>
        </button>
      </div>
      <svg className="es" width="316" height="230" viewBox="0 0 316 230" role="img" aria-label="A medal with a star" style={css({ display: 'block', margin: '0 auto' })}>
        <g transform="translate(158 118)">
          {Array.from({ length: 12 }, (_, n) => (
            <rect key={n} x="-7" y="-112" width="14" height="34" rx="7" fill={COLOR.ink} transform={`rotate(${n * 30})`} />
          ))}
          <circle r="74" fill="#F6F1E7" stroke={COLOR.ink} stroke-width="4" />
          <path d="M0 -40 L11.8 -16.2 L38 -12.4 L19 6.2 L23.5 32.4 L0 20 L-23.5 32.4 L-19 6.2 L-38 -12.4 L-11.8 -16.2 Z" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="4" stroke-linejoin="round" />
        </g>
      </svg>
      <h1 id="milestone-title" className="e1" style={css({ margin: '10px 0 0', fontFamily: FONT.display, fontSize: 40, fontWeight: 600, lineHeight: 1.04, letterSpacing: '-1.3px', textAlign: 'center' })}>
        <span data-testid="milestone-big" style={css({ display: 'inline-block', background: COLOR.ink, color: COLOR.sun, borderRadius: 999, padding: '2px 18px 4px' })}>{copy.big}</span>
        <br />
        {copy.line}
      </h1>
      <p data-testid="milestone-sub" className="e2" style={css({ margin: '12px 0 0', textAlign: 'center', fontSize: 15, lineHeight: 1.45 })}>{copy.sub}</p>
      {copy.reward && (
        <div style={css({ display: 'flex', justifyContent: 'center', marginTop: 12 })}>
          <span data-testid="milestone-reward" style={css({ display: 'inline-flex', alignItems: 'center', gap: 6, background: COLOR.white, border: `2px solid ${COLOR.ink}`, borderRadius: 999, padding: '6px 14px', fontSize: 14, fontWeight: 700 })}>
            <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true">
              <g fill={COLOR.cobalt}>
                <rect x="8" y="1" width="4" height="18" rx="2" />
                <rect x="8" y="1" width="4" height="18" rx="2" transform="rotate(45 10 10)" />
                <rect x="8" y="1" width="4" height="18" rx="2" transform="rotate(90 10 10)" />
                <rect x="8" y="1" width="4" height="18" rx="2" transform="rotate(135 10 10)" />
              </g>
            </svg>
            {copy.reward}
          </span>
        </div>
      )}
      <div style={css({ marginTop: 'auto', display: 'flex', gap: 8 })}>
        <button type="button" className="b" data-testid="milestone-share" onClick={() => void share()} style={css({ height: 56, padding: '0 22px', borderRadius: 999, border: `2px solid ${COLOR.ink}`, background: 'transparent', fontFamily: FONT.body, fontSize: 15, fontWeight: 600, color: COLOR.ink, cursor: 'pointer' })}>
          <span aria-live="polite">{copied ? 'Copied' : 'Share'}</span>
        </button>
        <div style={css({ flex: 1 })}>
          <CircleButton label="Keep going" onClick={onClose} circle={COLOR.sun} testId="milestone-continue" />
        </div>
      </div>
    </div>
  );
}

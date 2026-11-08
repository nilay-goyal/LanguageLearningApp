// A milestone celebration (V8Milestone.dc.html): 100 words saved, 7 days in a row, or a new level or stage. It takes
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
      style={css({ position: 'absolute', inset: 0, zIndex: 6, boxSizing: 'border-box', borderRadius: 24, overflow: 'hidden', fontFamily: FONT.body, background: BACKGROUND[copy.tone], color: COLOR.ink, display: 'flex', flexDirection: 'column', padding: 22, outline: 'none' })}
    >
      <div style={css({ display: 'flex', justifyContent: 'flex-end' })}>
        <button type="button" className="b" aria-label="Close" data-testid="milestone-close" onClick={onClose} style={css({ width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(18,18,18,0.08)', border: 'none', cursor: 'pointer' })}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke={COLOR.ink} stroke-width="2" stroke-linecap="round" /></svg>
        </button>
      </div>
      <svg className="es" width="316" height="230" viewBox="0 0 316 230" aria-hidden="true" style={css({ display: 'block', marginTop: -10 })}>
        <g fill={COLOR.ink}><circle cx="40" cy="40" r="7" /><circle cx="276" cy="60" r="6" /><circle cx="20" cy="170" r="5" /><circle cx="296" cy="180" r="7" /></g>
        <g transform="translate(30 90) rotate(-20)"><g fill={COLOR.cobalt}><circle cx="0" cy="-8" r="8" /><circle cx="8" cy="0" r="8" /><circle cx="0" cy="8" r="8" /><circle cx="-8" cy="0" r="8" /></g></g>
        <g transform="translate(286 120) rotate(18)"><g fill={COLOR.pink} stroke={COLOR.ink} stroke-width="2"><circle cx="0" cy="-8" r="8" /><circle cx="8" cy="0" r="8" /><circle cx="0" cy="8" r="8" /><circle cx="-8" cy="0" r="8" /></g></g>
        <g transform="translate(250 20)"><path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" /></g>
        <g transform="translate(60 14)"><path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" fill={COLOR.ink} /></g>
        <path d="M158 228 V170" stroke={COLOR.ink} stroke-width="4" stroke-linecap="round" />
        <path d="M158 206 C146 192 132 195 129 204 C141 212 151 212 158 206Z M158 196 C170 182 184 185 187 194 C175 202 165 202 158 196Z" fill={COLOR.leaf} stroke={COLOR.ink} stroke-width="2.5" stroke-linejoin="round" />
        <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="6"><circle cx="158" cy="56" r="28" /><circle cx="188" cy="86" r="28" /><circle cx="158" cy="116" r="28" /><circle cx="128" cy="86" r="28" /></g>
        <g fill={COLOR.tangerine}><circle cx="158" cy="56" r="28" /><circle cx="188" cy="86" r="28" /><circle cx="158" cy="116" r="28" /><circle cx="128" cy="86" r="28" /><circle cx="158" cy="86" r="34" /></g>
        <path d="M144 82 Q149 75 154 82 M162 82 Q167 75 172 82" stroke={COLOR.ink} stroke-width="3" fill="none" stroke-linecap="round" />
        <path d="M145 94 Q158 110 171 94 Z" fill={COLOR.ink} />
        <path d="M100 70 C88 58 92 44 100 46" stroke={COLOR.ink} stroke-width="5" fill="none" stroke-linecap="round" />
        <path d="M216 70 C228 58 224 44 216 46" stroke={COLOR.ink} stroke-width="5" fill="none" stroke-linecap="round" />
        <g transform="rotate(-12 162 40)"><ellipse cx="162" cy="40" rx="32" ry="12" fill={COLOR.ink} /><circle cx="165" cy="27" r="4.5" fill={COLOR.ink} /></g>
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

// "Finish setting up" (V10FinishSetup.dc.html): what the popup shows instead of Home when onboarding was closed
// part-way. Their flower is still a seed, the setup steps are listed with the finished ones ticked, and one
// button reopens onboarding at the first unfinished card.
import { setupLine, setupRows } from '../onboarding/finish';
import { Seed } from '../onboarding/cards';
import type { Progress } from '../progress/types';
import { CircleButton, COLOR, css, FONT } from '../ui';

export function FinishSetup({ progress, accounts, signedIn = false, onFinish }: { progress: Progress; accounts: boolean; signedIn?: boolean; onFinish: () => void }) {
  const rows = setupRows(progress, accounts, signedIn);
  return (
    <div
      data-testid="finish-setup"
      style={css({ width: 360, height: 600, boxSizing: 'border-box', borderRadius: 24, position: 'relative', overflow: 'hidden', fontFamily: FONT.body, background: COLOR.sun, color: COLOR.ink, padding: 22, display: 'flex', flexDirection: 'column' })}
    >
      <div className="es" style={css({ display: 'flex', justifyContent: 'center', marginTop: 4 })}>
        <Seed size={120} />
      </div>
      <h1 className="e1" style={css({ margin: '6px 0 0', textAlign: 'center', fontFamily: FONT.display, fontSize: 32, fontWeight: 600, lineHeight: 1.06, letterSpacing: '-1px' })}>
        Your flower is still a <span style={css({ display: 'inline-block', background: COLOR.ink, color: COLOR.sun, borderRadius: 999, padding: '0 14px 3px' })}>seed</span>
      </h1>
      <p className="e2" data-testid="finish-line" style={css({ margin: '8px 0 0', textAlign: 'center', fontSize: 14 })}>{setupLine(rows)}</p>
      <ol className="e3" aria-label="Setup steps" style={css({ listStyle: 'none', margin: '18px 0 0', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 9, background: COLOR.cream, border: `2px solid ${COLOR.ink}`, borderRadius: 26 })}>
        {rows.map((r, i) => (
          <li key={r.label} data-testid={`finish-row-${i}`} data-done={r.done ? 'true' : 'false'} style={css({ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, ...(r.done ? { opacity: 0.72, textDecoration: 'line-through' } : { fontWeight: 600 }) })}>
            {r.done ? (
              <span style={css({ width: 24, height: 24, flex: 'none', borderRadius: '50%', background: COLOR.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
                <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 6.2l2.3 2.3 4.7-5" stroke={COLOR.sun} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span style={css({ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' })}>Done: </span>
              </span>
            ) : (
              <span style={css({ width: 24, height: 24, flex: 'none', borderRadius: '50%', border: `2px solid ${COLOR.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 })}>{i + 1}</span>
            )}
            {r.label}
          </li>
        ))}
      </ol>
      <div className="e4" style={css({ marginTop: 'auto' })}>
        <CircleButton label="Finish setting up" sub="About 1 minute" onClick={onFinish} circle={COLOR.tangerine} testId="finish-button" />
      </div>
    </div>
  );
}

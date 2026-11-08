// "No subtitles in 7 months" (V8Forecast.dc.html): reached from the Journey header. A curve from where they are to
// "no help", and a pace switch to try a different daily time. Trying a pace changes this screen only: it does
// not change their goal. It is an estimate, and says so.
import { useState } from 'preact/hooks';
import { forecast, goalMinutes, type Pace, PACES, startingPace, levelInfo, type Progress, NO_HELP } from '../progress';
import { COLOR, css, FONT, MascotHead } from '../ui';

const WIDTH = 360;
const TOP_Y = 30;
/** Where the curve starts on the chart, and the y of "no help" at the top. */
const START_X = 30;
/** The slowest pace sets how wide the chart is. */
const SLOWEST: Pace = PACES[0];

export function Forecast({ progress: p, now, onBack }: { progress: Progress; now: number; onBack: () => void }) {
  const [pace, setPace] = useState<Pace>(() => startingPace(goalMinutes(p)));
  const f = forecast(p, pace, now);
  const slowest = forecast(p, SLOWEST, now).days;
  // The further away "no help" is, the further right the curve ends.
  const ex = Math.round(120 + 210 * Math.min(1, f.days / Math.max(1, slowest)));
  // Higher understanding sits higher up the chart: "no help" is the top line, nothing is the bottom.
  const y0 = Math.round(TOP_Y + (NO_HELP - Math.min(NO_HELP, f.nowPct / 100)) * 186.4);
  const curve = `M${START_X} ${y0} C${Math.round(START_X + 0.3 * (ex - START_X))} ${y0 - 6} ${Math.round(START_X + 0.65 * (ex - START_X))} ${Math.round(TOP_Y + (y0 - TOP_Y) * 0.27)} ${ex} ${TOP_Y + 2}`;
  const stage = levelInfo(p.totalSecs).stage;

  return (
    <section data-testid="forecast" className="on-dark" style={css({ width: 360, height: 600, boxSizing: 'border-box', borderRadius: 24, position: 'relative', overflow: 'hidden', fontFamily: FONT.body, background: COLOR.cobalt, color: COLOR.white })}>
      <div style={css({ padding: '16px 20px 0' })}>
        <button type="button" className="b" data-testid="forecast-back" onClick={onBack} style={css({ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 36, padding: 0, background: 'transparent', border: 'none', fontFamily: FONT.body, fontSize: 13, fontWeight: 600, color: COLOR.white, cursor: 'pointer' })}>
          <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 4L6 9l5 5" stroke={COLOR.white} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
          Journey
        </button>
        <h1 className="e1" style={css({ margin: '6px 0 0', fontFamily: FONT.display, fontSize: 30, fontWeight: 600, lineHeight: 1.1, letterSpacing: '-1px' })}>
          No subtitles in{' '}
          <span data-testid="forecast-when" style={css({ display: 'inline-block', background: COLOR.sun, color: COLOR.ink, borderRadius: 999, padding: '0 14px 3px' })}>{f.when}</span>
        </h1>
        <p data-testid="forecast-line" className="e2" style={css({ margin: '8px 0 0', fontSize: 13, opacity: 0.85 })}>At {f.minutesPerDay} min a day. That's around {f.date}.</p>
      </div>
      <svg width={WIDTH} height="200" viewBox="0 0 360 200" role="img" aria-label={`Understanding rising from ${f.nowPct} percent now to no help around ${f.date}`} style={css({ display: 'block', marginTop: 10 })}>
        <path d={`M24 ${TOP_Y} H340`} stroke={COLOR.white} stroke-opacity="0.25" stroke-dasharray="3 6" />
        <text x="340" y="22" text-anchor="end" font-family="Inter, sans-serif" font-size="11" fill={COLOR.white} fill-opacity="0.8">{Math.round(NO_HELP * 100)}% · no help</text>
        <path d={curve} stroke={COLOR.sun} stroke-width="4" fill="none" stroke-linecap="round" />
        <circle cx={START_X} cy={y0} r="7" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2.5" />
        <text x={START_X} y={y0 + 28} font-family="Inter, sans-serif" font-size="11" font-weight="700" fill={COLOR.white}>Now · {f.nowPct}%</text>
        <g transform={`translate(${ex} ${TOP_Y})`}>
          <g transform="translate(-33 -51) scale(0.3)"><MascotHead stage={stage} wearing={p.wearing} /></g>
        </g>
      </svg>
      <div style={css({ padding: '0 20px' })}>
        <p style={css({ margin: '0 0 8px', fontSize: 13, fontWeight: 600 })}>Try a different pace</p>
        <div role="group" aria-label="Minutes a day" style={css({ display: 'flex', gap: 6, background: 'rgba(255,255,255,0.14)', borderRadius: 999, padding: 4 })}>
          {PACES.map((m) => (
            <button key={m} type="button" className="b" data-testid={`pace-${m}`} aria-pressed={pace === m ? 'true' : 'false'} onClick={() => setPace(m)} style={css({ flex: 1, height: 40, border: 'none', borderRadius: 999, fontFamily: FONT.body, fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(pace === m ? { background: COLOR.white, color: COLOR.ink } : { background: 'transparent', color: COLOR.white }) })}>
              {m} min
            </button>
          ))}
        </div>
        <p style={css({ margin: '14px 0 0', fontSize: 12, lineHeight: 1.45, opacity: 0.92 })}>An estimate from your last two weeks of watching. It gets sharper the more you watch.</p>
      </div>
    </section>
  );
}

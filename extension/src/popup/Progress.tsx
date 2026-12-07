// Popup · Progress: hours watched, level, this week against last week, words, and the forecast. It replaces the
// Journey map. Everything here is counted on this computer from what the person actually watched, nothing is
// compared with other people.
import { useState } from 'preact/hooks';
import { addDays, dayKey, forecast, goalMinutes, levelInfo, NO_HELP, type Pace, PACES, type Progress, startingPace, wiltingWords } from '../progress';
import { COLOR, css, FONT } from '../ui';
import { timeLeft } from './Home';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Seconds watched on each of the last `n` days ending at `now`, oldest first. */
export function lastDays(p: Progress, now: number, n: number, endOffset = 0): { key: string; secs: number }[] {
  const today = dayKey(now);
  return Array.from({ length: n }, (_, i) => {
    const key = addDays(today, -(n - 1 - i) - endOffset);
    return { key, secs: p.secsByDay[key] ?? 0 };
  });
}

/** "42" and "h" for 42 hours, "35" and "min" under an hour. */
export function watched(secs: number): { value: string; unit: string } {
  if (secs < 3600) return { value: String(Math.floor(secs / 60)), unit: 'min' };
  const hours = secs / 3600;
  return { value: hours < 100 ? String(Math.round(hours * 10) / 10) : String(Math.round(hours)), unit: 'h' };
}

/** "3 h 10 min", "40 min", "0 min". */
export function duration(secs: number): string {
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** How the week compares with the one before, in words. Says nothing when there is nothing to compare. */
export function weekChange(thisWeek: number, lastWeek: number): string {
  if (lastWeek === 0) return thisWeek === 0 ? 'Nothing yet this week' : 'Your first week';
  const diff = thisWeek - lastWeek;
  if (Math.abs(diff) < 60) return 'Same as last week';
  return `${diff > 0 ? 'Up' : 'Down'} ${duration(Math.abs(diff))} on last week`;
}

const card = css({ borderRadius: 22, border: `2px solid ${COLOR.ink}`, padding: '12px 14px', boxSizing: 'border-box' });

export function Progress({ progress: p, languageName, now, onWords }: { progress: Progress; languageName: string; now: number; onWords: () => void }) {
  const [pace, setPace] = useState<Pace>(() => startingPace(goalMinutes(p)));
  const level = levelInfo(p.totalSecs);
  const shown = watched(p.totalSecs);
  const week = lastDays(p, now, 7);
  const before = lastDays(p, now, 7, 7);
  const weekSecs = week.reduce((a, d) => a + d.secs, 0);
  const lastSecs = before.reduce((a, d) => a + d.secs, 0);
  const goalSecs = goalMinutes(p) * 60;
  // Bars share one scale: the tallest day, or the daily goal if that is higher.
  const top = Math.max(goalSecs, ...week.map((d) => d.secs), 1);
  const fading = wiltingWords(p, now).length;
  const words = Object.keys(p.words).length;
  const f = forecast(p, pace, now);
  const levelPct = Math.round(level.fraction * 100);

  return (
    <section data-testid="tab-progress-card" style={css({ width: 360, height: 600, boxSizing: 'border-box', background: COLOR.cobalt, color: COLOR.white, borderRadius: 0, position: 'relative', overflow: 'hidden', fontFamily: FONT.body })}>
      <div data-testid="progress-scroll" tabIndex={0} aria-label="Progress, scroll to see more" style={css({ position: 'absolute', inset: 0, bottom: 70, overflowY: 'auto', padding: '18px 14px 14px' })}>
        <div style={css({ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 6px' })}>
          <h1 style={css({ margin: 0, fontFamily: FONT.display, fontSize: 18, fontWeight: 700, letterSpacing: '-0.4px' })}>Progress</h1>
          <span style={css({ fontSize: 13, fontWeight: 600, opacity: 0.85 })}>{languageName}</span>
        </div>

        <div style={css({ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '6px 6px 0' })}>
          <div>
            <div style={css({ fontFamily: FONT.display, fontWeight: 700, letterSpacing: '-3px', lineHeight: 0.95, display: 'flex', alignItems: 'baseline', gap: 4 })}>
              <span data-testid="progress-hours" style={css({ fontSize: 68, fontVariantNumeric: 'tabular-nums' })}>{shown.value}</span>
              <span style={css({ fontSize: 26, letterSpacing: '-1px' })}>{shown.unit}</span>
            </div>
            <div style={css({ fontSize: 13, marginTop: 4 })}>watched in {languageName}</div>
          </div>
          <span data-testid="progress-level" style={css({ background: COLOR.sun, color: COLOR.ink, borderRadius: 999, padding: '6px 14px', fontFamily: FONT.display, fontSize: 18, fontWeight: 700, letterSpacing: '-0.4px', marginBottom: 20 })}>Level {level.level}</span>
        </div>

        <div style={css({ padding: '12px 6px 0' })}>
          <div role="img" aria-label={`${levelPct} percent of the way to level ${level.level + 1}`} style={css({ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.22)', overflow: 'hidden' })}>
            <div style={css({ width: `${levelPct}%`, height: '100%', background: COLOR.sun, borderRadius: 4 })} />
          </div>
          <div data-testid="progress-next" style={css({ fontSize: 12, marginTop: 5, opacity: 0.9 })}>{timeLeft(Math.max(1, Math.ceil(level.left / 60)))} of watching to level {level.level + 1}</div>
        </div>

        <div data-testid="progress-week" style={css({ ...card, background: COLOR.cream, color: COLOR.ink, marginTop: 10 })}>
          <div style={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' })}>
            <span style={css({ fontSize: 12, fontWeight: 600 })}>Last 7 days</span>
            <span data-testid="progress-week-change" style={css({ fontSize: 12 })}>{weekChange(weekSecs, lastSecs)}</span>
          </div>
          <div data-testid="progress-week-total" style={css({ fontFamily: FONT.display, fontSize: 24, fontWeight: 700, letterSpacing: '-0.6px', fontVariantNumeric: 'tabular-nums' })}>{duration(weekSecs)}</div>
          <div style={css({ position: 'relative', height: 44, marginTop: 6, display: 'flex', alignItems: 'flex-end', gap: 6 })}>
            <div aria-hidden="true" style={css({ position: 'absolute', left: 0, right: 0, bottom: `${Math.round((goalSecs / top) * 44)}px`, borderTop: `2px dashed ${COLOR.ink}`, opacity: 0.35 })} />
            {week.map((d, i) => (
              <div key={d.key} style={css({ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' })}>
                <div title={duration(d.secs)} style={css({ width: '100%', height: Math.max(d.secs > 0 ? 4 : 2, Math.round((d.secs / top) * 44)), borderRadius: 6, background: d.secs >= goalSecs ? COLOR.tangerine : d.secs > 0 ? COLOR.pink : 'rgba(18,18,18,0.14)' })} />
              </div>
            ))}
          </div>
          <div aria-hidden="true" style={css({ display: 'flex', gap: 6, marginTop: 4 })}>
            {week.map((d) => (
              <span key={d.key} style={css({ flex: 1, textAlign: 'center', fontSize: 10, fontWeight: 600, opacity: 0.6 })}>{DAY_LETTERS[new Date(`${d.key}T12:00:00`).getDay()]}</span>
            ))}
          </div>
        </div>

        <button type="button" className="b" data-testid="progress-words" onClick={onWords} style={css({ ...card, width: '100%', marginTop: 8, background: COLOR.sun, color: COLOR.ink, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontFamily: FONT.body, textAlign: 'left' })}>
          <span>
            <span style={css({ display: 'block', fontSize: 12, fontWeight: 600 })}>Words</span>
            <span style={css({ fontFamily: FONT.display, fontSize: 20, fontWeight: 700, letterSpacing: '-0.5px', fontVariantNumeric: 'tabular-nums' })}>{words} met{fading > 0 ? `, ${fading} fading` : ''}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>

        <div data-testid="progress-forecast" style={css({ ...card, background: COLOR.lilac, color: COLOR.ink, marginTop: 8 })}>
          <div style={css({ fontSize: 12, fontWeight: 600 })}>Forecast</div>
          <div style={css({ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, letterSpacing: '-0.6px', lineHeight: 1.1 })}>
            No subtitles in <span data-testid="forecast-when" style={css({ display: 'inline-block', background: COLOR.ink, color: COLOR.lilac, borderRadius: 999, padding: '0 10px 2px' })}>{f.when}</span>
          </div>
          <div data-testid="forecast-line" style={css({ fontSize: 12, marginTop: 4 })}>At {pace} min a day, around {f.date}.</div>
          <div role="group" aria-label="Minutes a day" style={css({ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.55)', borderRadius: 999, padding: 3, marginTop: 8 })}>
            {PACES.map((m) => (
              <button key={m} type="button" className="b" data-testid={`pace-${m}`} aria-pressed={pace === m ? 'true' : 'false'} onClick={() => setPace(m)} style={css({ flex: 1, height: 34, border: 'none', borderRadius: 999, fontFamily: FONT.body, fontSize: 12, fontWeight: 600, cursor: 'pointer', ...(pace === m ? { background: COLOR.ink, color: COLOR.white } : { background: 'transparent', color: COLOR.ink }) })}>
                {m} min
              </button>
            ))}
          </div>
          <div style={css({ fontSize: 11, marginTop: 6, opacity: 0.8 })}>An estimate from your last two weeks. "No subtitles" means understanding {Math.round(NO_HELP * 100)}% without help.</div>
        </div>
      </div>
    </section>
  );
}

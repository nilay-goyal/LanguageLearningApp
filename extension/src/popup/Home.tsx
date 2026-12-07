// Popup · Home (design V18_09_Home.dc.html): the streak flame, today's minutes, the next level, fading words to
// review, and one button that opens the streaming service.
import { goalMinutes, levelInfo, minutesLeft, minutesToday, minutesToSave, type Progress, streakNow } from '../progress';
import { COLOR, css, FONT, PlayIcon } from '../ui';
import { Card } from './common';

export interface HomeProps {
  progress: Progress;
  /** The language being learned, as shown on the chip. */
  languageName: string;
  /** The service the open button names, like "Netflix". */
  serviceName: string;
  now: number;
  enabled: boolean;
  /** How many saved words are fading and ready to review. */
  fadingWords: number;
  /** The service is already open in a tab, so the button goes back to it instead of opening another. */
  serviceOpen?: boolean;
  onToggle: () => void;
  /** The settings button was pressed. "How it works" is in Settings, under Help. */
  onSettings: () => void;
  onOpen: () => void;
  /** The language chip was pressed: open the language switcher. */
  onLanguage: () => void;
  /** The fading words row was pressed: go to Words. */
  onReview: () => void;
}

/** The flame grows with the streak: a plain one, then a second layer from 7 days, then a hot core from 30. */
function Flame({ days }: { days: number }) {
  const tier = days >= 30 ? 3 : days >= 7 ? 2 : 1;
  const scale = [0, 0.78, 1, 1.12][tier]!;
  const outer = tier >= 3 ? '#F05A28' : COLOR.tangerine;
  return (
    <svg width="210" height="230" viewBox="0 0 210 230" role="img" aria-label={`Streak flame, ${days} ${days === 1 ? 'day' : 'days'}`} style={css({ display: 'block', margin: '0 auto', transform: `scale(${scale})`, transformOrigin: '50% 100%' })}>
      <g opacity={tier >= 2 ? 1 : 0}>
        <circle cx="30" cy="80" r="5" fill={COLOR.tangerine} stroke="#2B2420" stroke-width="2" />
        <circle cx="182" cy="60" r="4" fill={COLOR.tangerine} stroke="#2B2420" stroke-width="2" />
        <circle cx="170" cy="130" r="3" fill="#2B2420" />
        <circle cx="40" cy="150" r="3" fill="#2B2420" />
      </g>
      <path d="M105 6 C120 46 176 70 176 140 C176 190 144 222 105 222 C66 222 34 190 34 140 C34 104 52 82 70 66 C70 92 82 106 96 110 C86 74 90 38 105 6 Z" fill={outer} stroke="#2B2420" stroke-width="3.5" stroke-linejoin="round" />
      <path opacity={tier >= 2 ? 1 : 0} d="M106 74 C114 100 146 116 146 156 C146 186 128 206 106 206 C84 206 66 188 66 160 C66 138 78 124 90 116 C90 132 98 140 106 142 C100 120 100 96 106 74 Z" fill={COLOR.sun} stroke="#2B2420" stroke-width="2.6" stroke-linejoin="round" />
      <path opacity={tier >= 3 ? 1 : 0} d="M106 130 C112 148 128 158 128 176 C128 192 118 200 106 200 C94 200 84 192 84 178 C84 164 96 156 100 150 C102 160 104 164 108 166 C104 152 102 142 106 130 Z" fill="#E6F1FF" stroke="#2B2420" stroke-width="2.2" stroke-linejoin="round" />
      <text x="106" y="188" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-size="64" font-weight="700" fill="#2B2420" letter-spacing="-3" style={{ fontVariantNumeric: 'tabular-nums' }}>{days}</text>
    </svg>
  );
}

const chip = css({ display: 'flex', alignItems: 'center', gap: 6, height: 34, padding: '0 11px', borderRadius: 999, border: 'none', background: 'rgba(255,255,255,0.6)', fontFamily: FONT.body, fontSize: 13, fontWeight: 700, color: COLOR.ink, cursor: 'pointer', boxSizing: 'border-box' });

/** "40 min" while it is under an hour away, "2.5 h" after that. */
export function timeLeft(minutes: number): string {
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min`;
  return `${Math.round((minutes / 60) * 10) / 10} h`;
}

export function Home({ progress: p, languageName, serviceName, now, enabled, fadingWords, serviceOpen = false, onToggle, onSettings, onOpen, onLanguage, onReview }: HomeProps) {
  const level = levelInfo(p.totalSecs);
  const goal = goalMinutes(p);
  const minutes = minutesToday(p, now);
  const fraction = Math.min(1, minutes / goal);
  const streak = streakNow(p, now);
  const toSave = minutesToSave(p, now);

  return (
    <Card background={COLOR.sun} testId="tab-home-card">
      <div style={css({ display: 'flex', alignItems: 'center', gap: 6, padding: '12px 12px 0' })}>
        <button type="button" className="b" data-testid="language-chip" aria-label={`Language: ${languageName}. Change language`} onClick={onLanguage} style={chip}>
          {languageName}
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 3.5L5 6.5l3-3" stroke={COLOR.ink} stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button type="button" className="b" data-testid="power" aria-pressed={enabled ? 'true' : 'false'} onClick={onToggle} style={{ ...chip, background: enabled ? COLOR.white : 'rgba(18,18,18,0.12)' }}>
          <span style={css({ width: 10, height: 10, borderRadius: '50%', display: 'block', background: enabled ? COLOR.green : COLOR.grey })} />
          {enabled ? 'On' : 'Paused'}
        </button>
        <span style={css({ flex: 1 })} />
        <button type="button" className="b" data-testid="settings-button" aria-label="Settings" onClick={onSettings} style={css({ ...chip, flex: 'none', width: 34, minWidth: 34, padding: 0, justifyContent: 'center', borderRadius: '50%' })}>
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
            <g stroke={COLOR.ink} stroke-width="1.8" stroke-linecap="round"><path d="M2 5h16M2 10h16M2 15h16" /></g>
            <g fill="#FFFFFF" stroke={COLOR.ink} stroke-width="1.8"><circle cx="7" cy="5" r="2.2" /><circle cx="13" cy="10" r="2.2" /><circle cx="8" cy="15" r="2.2" /></g>
          </svg>
        </button>
      </div>

      <div style={css({ position: 'relative', marginTop: 8, height: 224 })}>
        <Flame days={streak} />
      </div>
      <h1 data-testid="streak-line" style={css({ margin: '2px 0 0', textAlign: 'center', fontFamily: FONT.display, fontSize: 30, fontWeight: 600, letterSpacing: '-1px' })}>
        {streak > 0 ? (
          <>
            <span data-testid="streak">{streak}</span> {streak === 1 ? 'day' : 'days in a row'}
          </>
        ) : (
          'Start a streak today'
        )}
      </h1>

      <div style={css({ display: 'flex', gap: 8, margin: '14px 14px 0' })}>
        <div style={css({ flex: 1, background: '#F6F1E7', border: `2px solid ${COLOR.ink}`, borderRadius: 22, padding: '10px 12px' })}>
          <div style={css({ fontSize: 12, fontWeight: 600 })}>Today</div>
          <div data-testid="minutes" style={css({ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px', fontVariantNumeric: 'tabular-nums' })}>
            {minutes} / {goal} min
          </div>
          <div style={css({ marginTop: 5, height: 8, borderRadius: 4, background: 'rgba(18,18,18,0.12)', overflow: 'hidden' })}>
            <div data-testid="ring" style={css({ width: `${Math.round(fraction * 100)}%`, height: '100%', background: COLOR.tangerine })} />
          </div>
        </div>
        <div style={css({ flex: 1, background: COLOR.cobalt, color: COLOR.white, border: `2px solid ${COLOR.ink}`, borderRadius: 22, padding: '10px 12px' })}>
          <div style={css({ fontSize: 12, fontWeight: 600 })}>Next level</div>
          <div style={css({ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px', fontVariantNumeric: 'tabular-nums' })}>Lvl {level.level + 1}</div>
          <div style={css({ fontSize: 12 })}>in {timeLeft(minutesLeft(level))} of watching</div>
        </div>
      </div>

      {fadingWords > 0 && (
        <button type="button" className="b" data-testid="fading-row" onClick={onReview} style={css({ margin: '8px 14px 0', display: 'flex', alignItems: 'center', gap: 8, minHeight: 40, fontFamily: FONT.body, fontSize: 13, fontWeight: 700, color: COLOR.ink, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' })}>
          <span style={css({ background: COLOR.ink, color: COLOR.sun, borderRadius: 999, padding: '3px 10px' })}>{fadingWords}</span>
          fading {fadingWords === 1 ? 'word' : 'words'} to review, 2 min
        </button>
      )}

      <div style={css({ position: 'absolute', left: 14, right: 14, bottom: 84 })}>
        <button type="button" className="b bk" data-testid="resume" onClick={onOpen} style={css({ width: '100%', display: 'flex', alignItems: 'center', gap: 12, background: COLOR.ink, color: COLOR.white, border: 'none', borderRadius: 999, height: 56, padding: '0 8px 0 22px', boxSizing: 'border-box', cursor: 'pointer', textAlign: 'left', fontFamily: FONT.body })}>
          <span style={css({ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 })}>
            <span style={css({ fontSize: 15, fontWeight: 600 })}>{serviceOpen ? `Back to ${serviceName}` : `Open ${serviceName}`}</span>
            <span style={css({ fontSize: 12, opacity: 0.7 })}>{toSave > 0 ? `${toSave} more min keeps your streak` : "Today's goal is done"}</span>
          </span>
          <span style={css({ width: 40, height: 40, flex: 'none', borderRadius: '50%', background: COLOR.tangerine, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
            <PlayIcon />
          </span>
        </button>
      </div>
    </Card>
  );
}

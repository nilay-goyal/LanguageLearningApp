// Popup · Home (design/handoff/screens/V3Home.dc.html).
import { levelInfo, minutesLeft, type Progress, STAGE_NAMES, streakNow, minutesToday, minutesToSave, goalMinutes } from '../progress';
import { COLOR, css, FONT, MascotHead, PlayIcon } from '../ui';
import { Card, GemChip } from './common';

const CX = 150;
const CY = 128;
const R = 112;
const CIRCUMFERENCE = 2 * Math.PI * R;

export interface HomeProps {
  progress: Progress;
  /** The language being learned, as shown on the chip. */
  languageName: string;
  /** The service the open button names, like "Netflix". */
  serviceName: string;
  now: number;
  enabled: boolean;
  onToggle: () => void;
  /** The settings button was pressed. "How it works" is in Settings, under Help. */
  onSettings: () => void;
  onWardrobe: () => void;
  onResume: () => void;
  /** The language chip was pressed: open the language switcher. */
  onLanguage: () => void;
}

export function Home({ progress: p, languageName, serviceName, now, enabled, onToggle, onSettings, onWardrobe, onResume, onLanguage }: HomeProps) {
  const level = levelInfo(p.totalSecs);
  const goal = goalMinutes(p);
  const minutes = minutesToday(p, now);
  const fraction = Math.min(1, minutes / goal);
  const streak = streakNow(p, now);
  const toSave = minutesToSave(p, now);
  // The dot sits where the ring ends, starting from the top and going clockwise.
  const angle = -Math.PI / 2 + fraction * 2 * Math.PI;
  const dot = { x: Math.round((CX + R * Math.cos(angle)) * 10) / 10, y: Math.round((CY + R * Math.sin(angle)) * 10) / 10 };

  return (
    <Card background={COLOR.sun} testId="tab-home-card">
      <div style={css({ display: 'flex', alignItems: 'center', gap: 6, padding: '14px 14px 0' })}>
        <button
          type="button"
          className="b"
          data-testid="language-chip"
          aria-label={`Language: ${languageName}. Change language`}
          onClick={onLanguage}
          style={css({ background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', color: COLOR.ink, display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 12px 0 10px', borderRadius: 999, border: `1.5px solid ${COLOR.ink}`, boxSizing: 'border-box', fontSize: 13, fontWeight: 600 })}
        >
          {languageName}
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 3.5L5 6.5l3-3" stroke={COLOR.ink} stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          data-testid="power"
          aria-pressed={enabled ? 'true' : 'false'}
          onClick={onToggle}
          style={css({
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            height: 36,
            padding: '0 12px 0 10px',
            borderRadius: 999,
            border: 'none',
            fontFamily: FONT.body,
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            color: COLOR.ink,
            background: enabled ? COLOR.white : 'rgba(18,18,18,0.12)',
          })}
        >
          <span style={css({ width: 10, height: 10, borderRadius: '50%', display: 'block', background: enabled ? COLOR.green : COLOR.grey })} />
          {enabled ? 'On' : 'Paused'}
        </button>
        <button
          type="button"
          className="b"
          data-testid="settings-button"
          aria-label="Settings"
          onClick={onSettings}
          style={css({ width: 36, height: 36, borderRadius: '50%', border: `1.5px solid ${COLOR.ink}`, background: 'transparent', color: COLOR.ink, padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' })}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <g stroke={COLOR.ink} stroke-width="1.7" stroke-linecap="round"><path d="M2 5h14M2 9h14M2 13h14" /></g>
            <g fill={COLOR.sun} stroke={COLOR.ink} stroke-width="1.7"><circle cx="6" cy="5" r="2" /><circle cx="12" cy="9" r="2" /><circle cx="7" cy="13" r="2" /></g>
          </svg>
        </button>
        <span style={css({ flex: 1 })} />
        <GemChip gems={p.gems} onClick={onWardrobe} />
      </div>

      <h1 style={css({ margin: '18px 20px 0', fontFamily: FONT.display, fontSize: 34, fontWeight: 600, lineHeight: 1.08, letterSpacing: '-1.1px' })}>
        {streak > 0 ? "You're on a" : 'Today starts a'}{' '}
        <span style={css({ display: 'inline-flex', alignItems: 'center', gap: 6, verticalAlign: 'middle', background: COLOR.ink, color: COLOR.white, borderRadius: 999, padding: '3px 14px 3px 6px', marginBottom: 4 })}>
          <span style={css({ width: 32, height: 32, borderRadius: '50%', background: COLOR.tangerine, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' })}>
            <svg width="16" height="18" viewBox="0 0 20 24" aria-hidden="true">
              <path d="M10 1c2 5 8 7 8 13.5a8 8 0 0 1-16 0c0-3.6 2-5.6 4-7.3 0 2.6 1.5 4 3 4C8.4 8 8.2 4.6 10 1z" fill={COLOR.ink} />
            </svg>
          </span>
          <span data-testid="streak">{Math.max(streak, 1)} day</span>
        </span>
        <br />
        streak
      </h1>

      <div style={css({ position: 'relative', height: 288, marginTop: 2 })}>
        <button
          type="button"
          data-testid="flower"
          aria-label={`Your flower, LVL ${level.level}, ${STAGE_NAMES[level.stage]}, ${minutes} of ${goal} minutes today. Open the wardrobe`}
          onClick={onWardrobe}
          style={css({ position: 'absolute', left: 30, top: 0, display: 'block', width: 300, height: 280, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' })}
        >
          <svg width="300" height="280" viewBox="0 0 300 280" aria-hidden="true">
            <circle cx={CX} cy={CY} r={R} stroke={COLOR.ink} stroke-opacity="0.12" stroke-width="10" fill="none" />
            <circle
              cx={CX}
              cy={CY}
              r={R}
              stroke={COLOR.ink}
              stroke-width="10"
              fill="none"
              stroke-linecap="round"
              stroke-dasharray={`${Math.round(CIRCUMFERENCE * fraction * 10) / 10} ${Math.round(CIRCUMFERENCE * 10) / 10}`}
              transform={`rotate(-90 ${CX} ${CY})`}
              data-testid="ring"
            />
            <circle cx={dot.x} cy={dot.y} r="9" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="3.5" />
            <path d="M150 198 V150" stroke={COLOR.ink} stroke-width="4" stroke-linecap="round" />
            <path d="M150 178 C140 166 128 168 125 176 C135 183 144 183 150 178Z M150 170 C160 158 172 160 175 168 C165 175 156 175 150 170Z" fill={COLOR.leaf} stroke={COLOR.ink} stroke-width="2.5" stroke-linejoin="round" />
            <MascotHead stage={level.stage} wearing={p.wearing} tx={40} />
            <path d="M102 196 H198 L192 214 H108 Z" fill={COLOR.cobalt} stroke={COLOR.ink} stroke-width="3" stroke-linejoin="round" />
            <path d="M110 214 H190 L180 262 H120 Z" fill={COLOR.cobalt} stroke={COLOR.ink} stroke-width="3" stroke-linejoin="round" />
            <text x="150" y="244" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-size="17" font-weight="700" fill={COLOR.white} letter-spacing="0.5">LVL {level.level}</text>
            <path d="M262 26 C263 34 266 37 274 38 C266 39 263 42 262 50 C261 42 258 39 250 38 C258 37 261 34 262 26Z" fill={COLOR.white} stroke={COLOR.ink} stroke-width="2" stroke-linejoin="round" />
            <path d="M26 30 C27 36 29 38 35 39 C29 40 27 42 26 48 C25 42 23 40 17 39 C23 38 25 36 26 30Z" fill={COLOR.ink} />
            <path d="M254 212 C254 206 262 206 262 211 C262 206 270 206 270 212 C270 218 262 222 262 225 C262 222 254 218 254 212Z" fill={COLOR.coral} stroke={COLOR.ink} stroke-width="1.6" />
          </svg>
        </button>
        <div style={css({ position: 'absolute', left: 10, top: 186, transform: 'rotate(-6deg)', background: COLOR.white, border: `2px solid ${COLOR.ink}`, borderRadius: 16, padding: '4px 10px', fontSize: 12, pointerEvents: 'none' })}>
          <b data-testid="minutes" style={css({ fontFamily: FONT.display, fontSize: 15 })}>{minutes}/{goal}</b> min
        </div>
        <div style={css({ position: 'absolute', right: 8, top: 108, transform: 'rotate(7deg)', background: COLOR.lilac, border: `2px solid ${COLOR.ink}`, borderRadius: 16, padding: '4px 10px', fontSize: 12, fontWeight: 600, pointerEvents: 'none' })}>
          {STAGE_NAMES[level.stage]} · {minutesLeft(level)} min<br />to Lvl {level.level + 1}
        </div>
      </div>

      <button
        type="button"
        data-testid="resume"
        onClick={onResume}
        style={css({ position: 'absolute', left: 14, right: 14, bottom: 84, display: 'flex', alignItems: 'center', gap: 12, background: COLOR.ink, color: COLOR.white, border: 'none', borderRadius: 999, height: 60, padding: '0 8px 0 20px', cursor: 'pointer', textAlign: 'left', fontFamily: FONT.body })}
      >
        <span style={css({ flex: 1, display: 'flex', flexDirection: 'column' })}>
          <span style={css({ fontSize: 15, fontWeight: 600 })}>{p.lastWatch ? 'Resume your episode' : `Open ${serviceName}`}</span>
          <span style={css({ fontSize: 12, opacity: 0.7 })}>{toSave > 0 ? `${toSave} min saves today's streak` : "Today's goal is done"}</span>
        </span>
        <span style={css({ width: 44, height: 44, borderRadius: '50%', background: COLOR.tangerine, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
          <PlayIcon />
        </span>
      </button>
    </Card>
  );
}

// Popup · Quests (V3Quests.dc.html): the day's three quests and the monthly challenge.
import {
  type AccessoryId,
  CHALLENGE_HOURS,
  CHALLENGE_SECS,
  challengeDone,
  challengeHours,
  daysLeftInMonth,
  goalMinutes,
  hoursUntilReset,
  itemById,
  minutesToday,
  PRIZE_GEMS,
  type Progress,
  QUEST_TITLES,
  questDone,
  type Quest,
  type QuestId,
} from '../progress';
import { COLOR, css, FONT, Gem, MascotHead } from '../ui';
import { Card } from './common';

const FILL: Record<QuestId, string> = { goal: COLOR.sun, save: COLOR.lilac, check: COLOR.pink };
const TILT: Record<QuestId, number> = { goal: -1.5, save: 1, check: -0.8 };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function questProgress(q: Quest, p: Progress, now: number): string {
  if (q.claimed) return 'Claimed';
  if (questDone(q)) return 'Done!';
  if (q.id === 'goal') return `${minutesToday(p, now)} of ${goalMinutes(p)} min`;
  return q.id === 'save' ? `${Math.floor(q.progress)} of ${q.target}` : `${Math.floor(q.progress)} of ${q.target} right`;
}

/** What the prize is called in "win the scarf". */
const PRIZE_WORDS: Record<AccessoryId, string> = { beret: 'the beret', sunglasses: 'the sunglasses', partyHat: 'the party hat', scarf: 'the scarf', crown: 'the crown', headphones: 'the headphones' };
export const prizeName = (prize: AccessoryId | 'gems') => (prize === 'gems' ? `${PRIZE_GEMS} gems` : PRIZE_WORDS[prize]);

/** A big sun flower with a small mascot wearing the prize in the middle. */
function PrizeArt({ prize }: { prize: AccessoryId | 'gems' }) {
  const k = 0.4;
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return { x: Math.round((66 + Math.cos(a) * 40) * 10) / 10, y: Math.round((66 + Math.sin(a) * 40) * 10) / 10 };
  });
  return (
    <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`This month's prize: ${prizeName(prize)}`} style={css({ flex: 'none' })}>
      <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="6">{petals.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r="20" />)}</g>
      <g fill={COLOR.sun}>{petals.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r="20" />)}<circle cx="66" cy="66" r="44" /></g>
      {prize === 'gems' ? (
        <g transform="translate(46 46)"><Gem size={40} color={COLOR.cobalt} /></g>
      ) : (
        <g transform={`translate(${66 - 110 * k} ${60 - 110 * k}) scale(${k})`}>
          <MascotHead stage="bud" wearing={{ [itemById(prize).slot]: prize }} />
        </g>
      )}
    </svg>
  );
}

export interface QuestsProps {
  progress: Progress;
  now: number;
  onClaimQuest: (id: QuestId) => void;
  onClaimChallenge: () => void;
}

export function Quests({ progress: p, now, onClaimQuest, onClaimChallenge }: QuestsProps) {
  const open = p.quests.items.filter((q) => !questDone(q));
  const pot = open.reduce((sum, q) => sum + q.reward, 0);
  const c = p.challenge;
  const done = challengeDone(c);
  const month = MONTHS[Number(c.month.slice(5)) - 1]!;

  return (
    <Card background={COLOR.tangerine} testId="tab-quests-card">
      <div style={css({ display: 'flex', alignItems: 'center', padding: '16px 18px 0' })}>
        <span style={css({ flex: 1, fontSize: 13, fontWeight: 600 })}>Quests</span>
        <span style={css({ fontSize: 12, fontWeight: 600, background: 'rgba(255,255,255,0.45)', borderRadius: 999, padding: '4px 10px' })}>New ones in {hoursUntilReset(now)} h</span>
      </div>
      <h1 data-testid="quests-heading" style={css({ margin: '8px 18px 0', fontFamily: FONT.display, fontSize: 30, fontWeight: 600, lineHeight: 1.08, letterSpacing: '-1px' })}>
        {open.length === 0 ? (
          'All done for today'
        ) : (
          <>
            {open.length === 1 ? '1 quest' : `${open.length} quests`} left today,{' '}
            <span style={css({ display: 'inline-flex', alignItems: 'center', gap: 5, verticalAlign: 'middle', background: COLOR.ink, color: COLOR.white, borderRadius: 999, padding: '2px 14px 4px 8px', marginBottom: 4 })}>
              <Gem size={20} />+{pot}
            </span>{' '}
            up for grabs
          </>
        )}
      </h1>

      <div style={css({ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px 0 10px' })}>
        <PrizeArt prize={c.prize} />
        <div style={css({ flex: 1 })}>
          <div style={css({ fontSize: 11, fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase' })}>{month} challenge</div>
          <div data-testid="challenge-title" style={css({ fontFamily: FONT.display, fontSize: 22, fontWeight: 700, lineHeight: 1.05, marginTop: 3 })}>Watch {CHALLENGE_HOURS} hours, win {prizeName(c.prize)}</div>
          <div style={css({ marginTop: 8, height: 10, borderRadius: 5, background: 'rgba(18,18,18,0.15)', overflow: 'hidden' })}>
            <div style={css({ width: `${Math.min(100, (c.secs / CHALLENGE_SECS) * 100)}%`, height: '100%', background: COLOR.ink, borderRadius: 5 })} />
          </div>
          {done && !c.claimed ? (
            <button
              type="button"
              data-testid="claim-challenge"
              onClick={onClaimChallenge}
              style={css({ marginTop: 6, height: 34, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 999, border: 'none', background: COLOR.ink, color: COLOR.white, fontFamily: FONT.body, fontSize: 12, fontWeight: 700, cursor: 'pointer' })}
            >
              Claim {prizeName(c.prize)}
            </button>
          ) : (
            <div data-testid="challenge-progress" style={css({ fontSize: 12, marginTop: 4 })}>
              {c.claimed ? 'Won! A new one starts next month' : `${challengeHours(c)} of ${CHALLENGE_HOURS} h · ${daysLeftInMonth(now)} days left`}
            </div>
          )}
        </div>
      </div>

      <div style={css({ display: 'flex', flexDirection: 'column', gap: 10, padding: '18px 14px 0' })}>
        {p.quests.items.map((q) => {
          const finished = questDone(q);
          const claimable = finished && !q.claimed;
          const pct = Math.min(100, (q.progress / q.target) * 100);
          const progress = questProgress(q, p, now);
          return (
            <button
              key={q.id}
              type="button"
              data-testid={`quest-${q.id}`}
              aria-label={`${QUEST_TITLES[q.id]}, ${progress}${claimable ? `. Tap to claim ${q.reward} gems` : ''}`}
              onClick={() => claimable && onClaimQuest(q.id)}
              style={css({
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                height: 58,
                boxSizing: 'border-box',
                padding: '0 8px 0 18px',
                borderRadius: 999,
                border: `2.5px solid ${COLOR.ink}`,
                background: COLOR.cream,
                color: COLOR.ink,
                fontFamily: FONT.body,
                cursor: claimable ? 'pointer' : 'default',
                transform: `rotate(${TILT[q.id]}deg)`,
              })}
            >
              <span style={css({ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, background: FILL[q.id], ...(pct < 100 ? { borderRight: `2.5px solid ${COLOR.ink}` } : {}) })} />
              <span style={css({ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' })}>
                <span style={css({ fontSize: 14, fontWeight: 700 })}>{QUEST_TITLES[q.id]}</span>
                <span style={css({ fontSize: 12, opacity: 0.8 })}>{progress}</span>
              </span>
              <span style={css({ position: 'relative', height: 38, display: 'flex', alignItems: 'center', padding: '0 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', ...(claimable ? { background: COLOR.ink, color: COLOR.white } : { background: 'rgba(255,255,255,0.75)', color: COLOR.ink }) })}>
                {claimable ? `Claim +${q.reward}` : q.claimed ? `✓ +${q.reward}` : `+${q.reward}`}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

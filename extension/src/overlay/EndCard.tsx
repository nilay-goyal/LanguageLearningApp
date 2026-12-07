// The end-of-episode card (V18_12_EndCard.dc.html): how today went, an estimate of how much of the language you
// already knew, a quick check on a word from the episode, and a rating that nudges the pace. It sits over the
// credits at the top right, clear of the bottom of the player where the service's own "Next episode" and "Skip"
// buttons are, and goes away by itself or with the close button. It lives in the caption layer's shadow root.
import { COLOR, css, FONT } from '../ui';

export type Rating = 'easy' | 'right' | 'hard';

export interface EndCardProps {
  /** The language being learned, for marking the word in the question. */
  language: string;
  box: { width: number; height: number };
  headline: string;
  minutes: number;
  /** Streak after today, shown when the goal is done. */
  streak: number | null;
  /** Minutes still to go to today's goal, shown when it isn't done. */
  toGoal: number;
  understood: { pct: number; delta: number | null } | null;
  quiz: { french: string; answers: string[]; correct: string } | null;
  picked: string | null;
  feedback: string | null;
  rating: Rating;
  onPick(answer: string): void;
  onRate(rating: Rating): void;
  /** The close button: dismiss the card. */
  onClose(): void;
}

const WIDTH = 372;
const EDGE = 18;
/** The card needs about this much height for everything. Shorter pictures scale it down. */
const NATURAL_HEIGHT = 400;
/** The strip along the bottom the card never enters: the service's own Next episode and Skip buttons, and its controls. */
const KEEP_CLEAR_BOTTOM = 190;
const MIN_SCALE = 0.6;

const RATINGS: [Rating, string][] = [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']];

/** "up 6 since last week", "down 2 since last week", or "the same as last week". */
export function deltaText(delta: number | null): string {
  if (delta === null) return '';
  if (delta === 0) return 'the same as last week';
  return `${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)} since last week`;
}

export function EndCard({ language, box, headline, minutes, streak, toGoal, understood, quiz, picked, feedback, rating, onPick, onRate, onClose }: EndCardProps) {
  const width = Math.min(WIDTH, box.width - 2 * EDGE);
  const height = NATURAL_HEIGHT;
  const scale = Math.max(MIN_SCALE, Math.min(1, (box.height - EDGE - KEEP_CLEAR_BOTTOM) / NATURAL_HEIGHT));
  const chip = { height: 40, borderRadius: 999, padding: '0 14px', fontFamily: FONT.body, fontSize: 13, fontWeight: 600 };

  return (
    <div
      role="dialog"
      aria-label="Episode finished"
      data-testid="end-card"
      style={css({ position: 'absolute', right: EDGE, top: EDGE, width, height, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: 'top right', background: COLOR.lilac, color: COLOR.ink, borderRadius: 30, padding: '20px 20px 18px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', fontFamily: FONT.body, textAlign: 'left', lineHeight: 'normal', pointerEvents: 'auto' })}
    >
      <div style={css({ display: 'flex', alignItems: 'center', gap: 12 })}>
        <div style={css({ flex: 1 })}>
          <div data-testid="end-headline" style={css({ fontFamily: FONT.display, fontSize: 24, fontWeight: 700, letterSpacing: '-0.5px', lineHeight: 1.05 })}>{headline}</div>
          <div data-testid="end-summary" style={css({ fontSize: 13, marginTop: 2 })}>
            +{minutes} min · {streak !== null ? <>streak now <b>{streak} {streak === 1 ? 'day' : 'days'}</b></> : `${toGoal} min to your goal`}
          </div>
        </div>
        <button type="button" data-testid="end-close" aria-label="Close" onClick={onClose} style={css({ flex: 'none', alignSelf: 'flex-start', width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'rgba(18,18,18,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 })}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke={COLOR.ink} stroke-width="2" stroke-linecap="round" /></svg>
        </button>
      </div>

      {understood && (
        <div style={css({ marginTop: 14, background: COLOR.sun, borderRadius: 22, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 })}>
          <span data-testid="end-understood" style={css({ fontFamily: FONT.display, fontSize: 34, fontWeight: 700, letterSpacing: '-1px' })}>{understood.pct}%</span>
          <span style={css({ fontSize: 13, lineHeight: 1.35, flex: 1 })}>
            understood without help{understood.delta === null ? '' : <>, <b>{deltaText(understood.delta)}</b></>}
          </span>
        </div>
      )}

      {quiz && (
        <>
          <p style={css({ margin: '14px 0 8px', fontSize: 13, fontWeight: 600 })}>
            Quick check: what does <i lang={language}>{quiz.french}</i> mean?
          </p>
          <div style={css({ display: 'flex', gap: 6, flexWrap: 'wrap' })}>
            {quiz.answers.map((answer) => {
              const isPicked = picked === answer;
              const look = isPicked
                ? answer === quiz.correct
                  ? { background: COLOR.ink, color: COLOR.white, border: `1.5px solid ${COLOR.ink}` }
                  : { background: 'transparent', color: COLOR.ink, border: `1.5px dashed ${COLOR.ink}` }
                : { background: COLOR.white, color: COLOR.ink, border: '1.5px solid transparent' };
              return (
                <button key={answer} type="button" data-testid="quiz-answer" disabled={picked !== null} aria-pressed={isPicked ? 'true' : 'false'} onClick={() => onPick(answer)} style={css({ ...chip, ...look, cursor: picked === null ? 'pointer' : 'default' })}>
                  {answer}
                </button>
              );
            })}
          </div>
          {feedback && <p data-testid="quiz-feedback" aria-live="polite" style={css({ margin: '8px 0 0', fontSize: 12, fontWeight: 600 })}>{feedback}</p>}
        </>
      )}

      <div style={css({ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6 })}>
        <span style={css({ fontSize: 12, fontWeight: 600, marginRight: 2, whiteSpace: 'nowrap' })}>This episode was</span>
        {RATINGS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-testid={`rate-${id}`}
            aria-pressed={rating === id ? 'true' : 'false'}
            onClick={() => onRate(id)}
            style={css({ height: 34, borderRadius: 999, padding: '0 9px', whiteSpace: 'nowrap', fontFamily: FONT.body, fontSize: 12, fontWeight: 600, cursor: 'pointer', ...(rating === id ? { background: COLOR.ink, color: COLOR.white, border: 'none' } : { background: 'transparent', color: COLOR.ink, border: '1.5px solid rgba(18,18,18,0.35)' }) })}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

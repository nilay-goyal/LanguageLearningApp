// The hover card on a French word, the "paused while you look" note and the mini bar (design/handoff/screens/
// HoverCard.dc.html). It lives inside the caption layer's shadow root, so Netflix's styles can't reach it.
import type { LookupResponse } from '../../../shared/protocol';
import type { RunUnit } from '../subtitles/ttml';
import { COLOR, css, FONT } from '../ui';

export interface HoverState {
  unit: RunUnit;
  /** Where the word is, relative to the video box: its centre, and its top and bottom edges. */
  anchor: { x: number; top: number; bottom: number };
  /** The meaning, or whether it is still coming or couldn't be found. */
  lookup: LookupResponse | 'pending' | 'failed';
  saved: boolean;
  /** The video was paused by the hover, not by the viewer. */
  paused: boolean;
  /** The language being learned, for marking the word. */
  language: string;
  /** Whether the browser has a voice for it. */
  canSpeak: boolean;
}

export interface MiniBar {
  streak: number;
  minutes: number;
  goal: number;
  canEasier: boolean;
  canHarder: boolean;
}

export interface HoverProps {
  state: HoverState;
  box: { width: number; height: number };
  mini: MiniBar;
  onSpeak(): void;
  onSave(): void;
  onKnow(): void;
  onEasier(): void;
  onHarder(): void;
  onEnter(): void;
  onLeave(): void;
}

const CARD_WIDTH = 300;
const CARD_HEIGHT_ESTIMATE = 250;
const EDGE = 12;
const GAP = 14;

const norm = (text: string) => text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** "verb · from rater", "noun · fem.". Empty until the meaning has arrived. */
export function chipText(unit: RunUnit, lookup: HoverState['lookup']): string {
  if (typeof lookup === 'string') return '';
  const parts: string[] = [lookup.pos];
  if (lookup.gender) parts.push(lookup.gender === 'f' ? 'fem.' : 'masc.');
  if (norm(lookup.lemma) !== norm(unit.french)) parts.push(`from ${lookup.lemma}`);
  return parts.join(' · ');
}

/** Where the card goes: above the word if there is room, otherwise below it, and always inside the picture. */
export function cardPlace(anchor: HoverState['anchor'], box: { width: number; height: number }): { left: number; top?: number; bottom?: number } {
  const left = Math.max(EDGE, Math.min(anchor.x - CARD_WIDTH / 2, box.width - CARD_WIDTH - EDGE));
  const room = anchor.top - GAP;
  return room >= CARD_HEIGHT_ESTIMATE + 60 ? { left, bottom: box.height - anchor.top + GAP } : { left, top: anchor.bottom + GAP };
}

export function HoverLayer({ state, box, mini, onSpeak, onSave, onKnow, onEasier, onHarder, onEnter, onLeave }: HoverProps) {
  const { unit, lookup } = state;
  const loaded = typeof lookup === 'object';
  const place = cardPlace(state.anchor, box);
  const chip = chipText(unit, lookup);

  const roundButton = { height: 44, borderRadius: 999, fontFamily: FONT.body, fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: 1 };
  const hint = { opacity: 0.55, fontWeight: 500 };
  const barButton = { height: 30, borderRadius: 999, border: 'none', padding: '0 12px', fontFamily: FONT.body, fontSize: 12, fontWeight: 600 };

  return (
    <>
      {state.paused && (
        <div data-testid="paused-note" style={css({ position: 'absolute', left: 20, top: 18, display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.12)', color: COLOR.white, borderRadius: 999, padding: '7px 14px 7px 10px', fontFamily: FONT.body, fontSize: 12, fontWeight: 500, pointerEvents: 'none' })}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2.5" width="2.6" height="9" rx="1" fill={COLOR.white} /><rect x="8.4" y="2.5" width="2.6" height="9" rx="1" fill={COLOR.white} /></svg>
          Paused while you look
        </div>
      )}

      <div data-testid="mini-bar" onMouseEnter={onEnter} onMouseLeave={onLeave} style={css({ position: 'absolute', right: 18, top: 16, display: 'flex', alignItems: 'center', gap: 4, background: COLOR.cream, color: COLOR.ink, borderRadius: 999, padding: '4px 4px 4px 12px', fontFamily: FONT.body, fontSize: 12, fontWeight: 600, pointerEvents: 'auto' })}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1C8 4 11 5 11 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1.5 1 2 1.5 2C6.5 5 6 3 7 1z" fill={COLOR.tangerine} /></svg>
        <span data-testid="mini-streak">{mini.streak}</span>
        <span style={css({ width: 1, height: 16, background: 'rgba(18,18,18,0.15)', margin: '0 6px' })} />
        <span data-testid="mini-minutes">{mini.minutes}/{mini.goal} min</span>
        <button type="button" data-testid="easier" disabled={!mini.canEasier} onClick={onEasier} style={css({ ...barButton, marginLeft: 6, background: COLOR.ink, color: COLOR.white, cursor: mini.canEasier ? 'pointer' : 'default', opacity: mini.canEasier ? 1 : 0.4 })}>Easier</button>
        <button type="button" data-testid="harder" disabled={!mini.canHarder} onClick={onHarder} style={css({ ...barButton, background: COLOR.sun, color: COLOR.ink, cursor: mini.canHarder ? 'pointer' : 'default', opacity: mini.canHarder ? 1 : 0.4 })}>Harder</button>
      </div>

      <div
        role="dialog"
        aria-label={`${unit.french}: meaning`}
        data-testid="hover-card"
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        style={css({ position: 'absolute', ...place, width: CARD_WIDTH, background: COLOR.cream, color: COLOR.ink, borderRadius: 28, padding: '18px 18px 16px', boxSizing: 'border-box', fontFamily: FONT.body, textAlign: 'left', lineHeight: 'normal', pointerEvents: 'auto' })}
      >
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" style={css({ position: 'absolute', right: -22, top: -26, pointerEvents: 'none' })}>
          <g fill={COLOR.purple} stroke={COLOR.ink} stroke-width="2"><circle cx="32" cy="16" r="13" /><circle cx="48" cy="32" r="13" /><circle cx="32" cy="48" r="13" /><circle cx="16" cy="32" r="13" /></g>
          <circle cx="32" cy="32" r="14" fill={COLOR.purple} />
          <circle cx="27" cy="30" r="2.6" fill={COLOR.ink} /><circle cx="37" cy="30" r="2.6" fill={COLOR.ink} />
          <path d="M28 37 Q32 40 36 37" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" />
        </svg>

        <div style={css({ display: 'flex', alignItems: 'baseline', gap: 10 })}>
          <span lang={state.language} data-testid="hover-french" style={css({ fontFamily: FONT.display, fontSize: 34, fontWeight: 700, letterSpacing: '-1px' })}>{unit.french}</span>
          <span data-testid="hover-ipa" style={css({ fontSize: 13, opacity: 0.7 })}>{loaded ? lookup.ipa : ''}</span>
          {state.canSpeak && (
            <button type="button" aria-label="Play pronunciation" data-testid="speak" onClick={onSpeak} style={css({ marginLeft: 'auto', width: 36, height: 36, borderRadius: '50%', border: 'none', background: COLOR.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', alignSelf: 'center', padding: 0 })}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z" fill={COLOR.white} /><path d="M11.5 5.5a3.5 3.5 0 0 1 0 5" stroke={COLOR.white} stroke-width="1.6" fill="none" stroke-linecap="round" /></svg>
            </button>
          )}
        </div>
        <div style={css({ minHeight: 22, marginTop: 4 })}>
          {chip && <span data-testid="hover-chip" style={css({ display: 'inline-block', fontSize: 11, fontWeight: 600, background: COLOR.lilac, borderRadius: 999, padding: '3px 9px' })}>{chip}</span>}
        </div>
        <p lang="en" data-testid="hover-gloss" style={css({ margin: '10px 0 0', fontSize: 17, fontWeight: 600 })}>{loaded ? lookup.gloss : unit.english}</p>
        <p lang="en" data-testid="hover-line" style={css({ margin: '8px 0 0', fontSize: 13, lineHeight: 1.45, opacity: 0.78 })}>&ldquo;{unit.line}&rdquo;</p>

        <div style={css({ display: 'flex', gap: 8, marginTop: 14 })}>
          <button type="button" data-testid="save" disabled={state.saved} onClick={onSave} style={css({ ...roundButton, border: 'none', background: COLOR.ink, color: COLOR.white, opacity: state.saved ? 0.7 : 1, cursor: state.saved ? 'default' : 'pointer' })}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1l1.8 3.8 4.2.5-3.1 2.9.8 4.1L7 10.3 3.3 12.3l.8-4.1L1 5.3l4.2-.5z" fill={COLOR.sun} /></svg>
            {state.saved ? 'Saved' : <>Save <span style={css(hint)}>S</span></>}
          </button>
          <button type="button" data-testid="know" onClick={onKnow} style={css({ ...roundButton, border: `1.5px solid ${COLOR.ink}`, background: 'transparent', color: COLOR.ink })}>
            I know it <span style={css(hint)}>K</span>
          </button>
        </div>
      </div>
    </>
  );
}

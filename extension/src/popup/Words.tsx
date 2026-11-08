// Popup · Words (V3Words.dc.html) and the three-card watering review that opens from it.
import { useState } from 'preact/hooks';
import { isWilting, knownNow, type Progress, type SavedWord, WATER_BATCH, wiltingWords, wordKey, wordsThisWeek } from '../progress';
import { COLOR, css, Dots, FONT } from '../ui';
import { Card } from './common';
import { ViewSwitch, WordList, type WordsView } from './WordList';

/** Where the word stickers sit. These are the design's nine positions. */
const SLOTS = [
  { x: 4, y: 4, r: -4, fs: 22, bg: COLOR.white },
  { x: 190, y: 0, r: 6, fs: 20, bg: COLOR.white },
  { x: 104, y: 60, r: -2, fs: 26, bg: COLOR.sun },
  { x: 0, y: 78, r: 5, fs: 18, bg: COLOR.white },
  { x: 248, y: 74, r: -6, fs: 18, bg: COLOR.lilac },
  { x: 18, y: 138, r: 3, fs: 20, bg: COLOR.white },
  { x: 200, y: 134, r: -3, fs: 18, bg: COLOR.cobalt, light: true },
  { x: 96, y: 190, r: -5, fs: 22, bg: COLOR.lilac },
  { x: 226, y: 190, r: 4, fs: 18, bg: COLOR.lilac },
];
const BOARD_WIDTH = 336;
/** How wide each position can be before it runs into its neighbour or the edge. */
const ROOM = [180, 140, 138, 98, 82, 176, 130, 124, 104];
/** The positions from roomiest to tightest, so the longest words go where they fit. */
const BY_ROOM = [0, 5, 1, 2, 6, 7, 8, 3, 4];
const CHAR_WIDTH = 0.52;
const PAD = 32;

/** The nine words to show: those that need water first, longest-waiting first, then the newest. */
export function wordsOnBoard(p: Progress, now: number): SavedWord[] {
  const wilting = wiltingWords(p, now);
  const rest = p.saved.filter((w) => !isWilting(w, now)).sort((a, b) => b.savedAt - a.savedAt);
  return [...wilting, ...rest].slice(0, SLOTS.length);
}

/** Puts the longest words in the roomiest positions and shrinks the type a little where a word is tight. */
export function arrange(words: SavedWord[]): { word: SavedWord; slot: (typeof SLOTS)[number]; fontSize: number; room: number }[] {
  const longest = [...words].sort((a, b) => b.french.length - a.french.length);
  return longest
    .map((word, i) => {
      const at = BY_ROOM[i]!;
      const room = ROOM[at]!;
      const fit = Math.floor((room - PAD) / (Math.max(word.french.length, 1) * CHAR_WIDTH));
      return { at, word, slot: SLOTS[at]!, fontSize: Math.max(12, Math.min(SLOTS[at]!.fs, fit)), room };
    })
    .sort((a, b) => a.at - b.at);
}

/** The flower beside the count: drooping while words are wilting, upright once they are watered. */
function WateringFlower({ wilting }: { wilting: boolean }) {
  return (
    <svg width="120" height="110" viewBox="0 0 120 110" aria-hidden="true" data-testid="words-flower" data-wilting={wilting ? 'true' : 'false'}>
      <path d={wilting ? 'M60 106 C60 92 58 84 52 76' : 'M60 106 V78'} stroke={COLOR.ink} stroke-width="3" fill="none" stroke-linecap="round" />
      <g transform={wilting ? 'rotate(28 44 60)' : 'translate(16 8)'}>
        <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width="5"><circle cx="44" cy="44" r="11" /><circle cx="57" cy="57" r="11" /><circle cx="44" cy="70" r="11" /><circle cx="31" cy="57" r="11" /></g>
        <g fill={COLOR.tangerine}><circle cx="44" cy="44" r="11" /><circle cx="57" cy="57" r="11" /><circle cx="44" cy="70" r="11" /><circle cx="31" cy="57" r="11" /><circle cx="44" cy="57" r="13" /></g>
        {wilting ? (
          <>
            <path d="M38 55 H42 M46 55 H50" stroke={COLOR.ink} stroke-width="2" stroke-linecap="round" />
            <path d="M40 63 Q44 60 48 63" stroke={COLOR.ink} stroke-width="1.8" fill="none" stroke-linecap="round" />
          </>
        ) : (
          <>
            <circle cx="39" cy="55" r="1.9" fill={COLOR.ink} /><circle cx="49" cy="55" r="1.9" fill={COLOR.ink} />
            <path d="M40 61 Q44 65 48 61" stroke={COLOR.ink} stroke-width="1.8" fill="none" stroke-linecap="round" />
          </>
        )}
      </g>
      <g transform="rotate(-24 92 26)">
        <rect x="76" y="16" width="34" height="24" rx="8" fill={COLOR.cobalt} stroke={COLOR.ink} stroke-width="2.5" />
        <path d="M78 24 L60 16" stroke={COLOR.ink} stroke-width="5" stroke-linecap="round" />
        <path d="M108 20 C120 18 120 36 108 34" stroke={COLOR.ink} stroke-width="2.5" fill="none" />
      </g>
      <path d="M60 32 q2 5 0 7 q-2-2 0-7z M66 40 q2 5 0 7 q-2-2 0-7z M56 44 q2 5 0 7 q-2-2 0-7z" fill={COLOR.cobalt} />
    </svg>
  );
}

export function Words({ progress: p, now, onWater, languageName, language }: { progress: Progress; now: number; onWater: () => void; languageName: string; language: string }) {
  const [flipped, setFlipped] = useState<string | null>(null);
  const [view, setView] = useState<WordsView>('cloud');
  const wilting = wiltingWords(p, now);
  const batch = Math.min(WATER_BATCH, wilting.length);
  const board = wordsOnBoard(p, now);

  if (view === 'list') return <WordList progress={p} now={now} language={language} view={view} onView={setView} />;

  return (
    <Card background={COLOR.pink} testId="tab-words-card">
      <div style={css({ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 18px 0' })}>
        <span style={css({ fontSize: 13, fontWeight: 600, flex: 1 })}>Your words</span>
        <ViewSwitch view={view} onChange={setView} compact />
        <span data-testid="words-week" style={css({ fontSize: 12, fontWeight: 600, background: COLOR.white, border: `1.5px solid ${COLOR.ink}`, borderRadius: 999, padding: '4px 10px' })}>
          +{wordsThisWeek(p, now)} this week
        </span>
      </div>

      <div style={css({ display: 'flex', alignItems: 'flex-end', padding: '0 12px 0 18px', height: 112 })}>
        <div style={css({ flex: 1 })}>
          <div data-testid="words-known" style={css({ fontFamily: FONT.display, fontSize: 96, fontWeight: 700, lineHeight: 0.88, letterSpacing: '-5px' })}>{knownNow(p)}</div>
          <div style={css({ fontSize: 14, fontWeight: 600, marginTop: 6 })}>words you know</div>
        </div>
        <WateringFlower wilting={wilting.length > 0} />
      </div>

      <button
        type="button"
        data-testid="water-button"
        disabled={batch === 0}
        onClick={onWater}
        style={css({
          margin: '16px 14px 0',
          width: 'calc(100% - 28px)',
          height: 56,
          borderRadius: 999,
          border: 'none',
          background: COLOR.ink,
          color: COLOR.white,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px 0 20px',
          fontFamily: FONT.body,
          cursor: batch === 0 ? 'default' : 'pointer',
          opacity: batch === 0 ? 0.55 : 1,
          textAlign: 'left',
        })}
      >
        <span style={css({ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' })}>
          <span style={css({ fontSize: 15, fontWeight: 600 })}>{batch === 0 ? 'All your words are watered' : `Water ${batch} wilting ${batch === 1 ? 'word' : 'words'}`}</span>
          <span style={css({ fontSize: 12, opacity: 0.7 })}>{batch === 0 ? 'They need water after a few days' : "2 min · counts toward today's goal"}</span>
        </span>
        <span style={css({ width: 42, height: 42, borderRadius: '50%', background: COLOR.tangerine, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
          <svg width="16" height="16" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 6h8M7 3l3 3-3 3" stroke={COLOR.ink} stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>

      <p style={css({ margin: '16px 18px 0', fontSize: 12, opacity: 0.75 })}>
        {board.length === 0 ? `Hover a ${languageName} word while you watch and press Save. It lands here.` : 'Saved from your shows. Tap one to flip it.'}
      </p>
      <div style={css({ position: 'relative', height: 236, margin: '8px 12px 0' })} data-testid="word-board">
        {arrange(board).map(({ word: w, slot, fontSize: fs, room }) => {
          const key = wordKey(w);
          const flip = flipped === key;
          const wilt = isWilting(w, now);
          // A flipped sticker shows the English, which can be wider, so it slides left to stay on the board
          // and sits on top of its neighbours while it is open.
          const flippedWidth = w.english.length * 15 * 0.5 + PAD;
          const x = flip ? Math.max(0, Math.min(slot.x, BOARD_WIDTH - flippedWidth)) : slot.x;
          const base = { position: 'absolute', left: x, top: slot.y, transform: `rotate(${slot.r}deg)`, minHeight: 44, padding: '6px 14px', borderRadius: 999, whiteSpace: 'nowrap', letterSpacing: '-0.3px', cursor: 'pointer', zIndex: flip ? 2 : 1, ...(flip ? {} : { maxWidth: room, overflow: 'hidden', textOverflow: 'ellipsis' }) };
          const look = flip
            ? { background: COLOR.ink, color: COLOR.white, border: `2px solid ${COLOR.ink}`, fontFamily: FONT.body, fontSize: 15, fontWeight: 600 }
            : wilt
              ? { background: COLOR.tangerine, color: COLOR.ink, border: `2px dashed ${COLOR.ink}`, fontFamily: FONT.display, fontSize: fs, fontWeight: 600 }
              : { background: slot.bg, color: slot.light ? COLOR.white : COLOR.ink, border: `2px solid ${COLOR.ink}`, fontFamily: FONT.display, fontSize: fs, fontWeight: 600 };
          return (
            <button
              key={key}
              type="button"
              data-testid="word"
              data-wilting={wilt ? 'true' : 'false'}
              aria-label={`${w.french}${wilt ? ', wilting' : ''}. ${flip ? `Means ${w.english}` : 'Tap to see the meaning'}`}
              onClick={() => setFlipped(flip ? null : key)}
              style={css({ ...base, ...look })}
            >
              {flip ? w.english : w.french}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/** Three saved words, one at a time: tap to flip, then "Got it" or "Not yet". */
export function WaterView({ words, onDone, onBack }: { words: SavedWord[]; onDone: (results: { french: string; english: string; gotIt: boolean }[]) => void; onBack: () => void }) {
  const [index, setIndex] = useState(0);
  const [flip, setFlip] = useState(false);
  const [results, setResults] = useState<{ french: string; english: string; gotIt: boolean }[]>([]);
  const word = words[index]!;

  const answer = (gotIt: boolean) => {
    const next = [...results, { french: word.french, english: word.english, gotIt }];
    if (index + 1 >= words.length) return onDone(next);
    setResults(next);
    setIndex(index + 1);
    setFlip(false);
  };
  const pill = { height: 56, borderRadius: 999, fontFamily: FONT.body, fontSize: 16, fontWeight: 600, cursor: 'pointer', flex: 1 };

  return (
    <Card background={COLOR.lilac} testId="water-card">
      <div style={css({ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 14px 0' })}>
        <button type="button" aria-label="Back to your words" data-testid="water-back" onClick={onBack} style={css({ width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.55)', border: 'none', padding: 0, cursor: 'pointer' })}>
          <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 4L6 9l5 5" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <h1 style={css({ margin: 0, flex: 1, fontFamily: FONT.display, fontSize: 26, fontWeight: 700, letterSpacing: '-0.8px' })}>Water your words</h1>
      </div>

      <div style={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 28 })}>
        <Dots count={words.length} index={index} />
        <span data-testid="water-progress" style={css({ fontSize: 12, fontWeight: 600 })}>{index + 1} of {words.length}</span>
      </div>

      <div style={css({ display: 'flex', justifyContent: 'center', marginTop: 70 })}>
        <button
          type="button"
          data-testid="water-word"
          aria-label={flip ? `Means ${word.english}. Tap to flip back` : `${word.french}. Tap to see the meaning`}
          onClick={() => setFlip(!flip)}
          style={css({
            minHeight: 96,
            minWidth: 160,
            maxWidth: 312,
            padding: '12px 28px',
            borderRadius: 999,
            transform: 'rotate(-3deg)',
            cursor: 'pointer',
            ...(flip
              ? { background: COLOR.ink, color: COLOR.white, border: `2px solid ${COLOR.ink}`, fontFamily: FONT.body, fontSize: 20, fontWeight: 600 }
              : { background: COLOR.white, color: COLOR.ink, border: `2px solid ${COLOR.ink}`, fontFamily: FONT.display, fontSize: 34, fontWeight: 600, letterSpacing: '-0.5px' }),
          })}
        >
          {flip ? word.english : word.french}
        </button>
      </div>
      <p style={css({ textAlign: 'center', margin: '18px 0 0', fontSize: 12, opacity: 0.75 })}>Tap it to flip.</p>

      <div style={css({ position: 'absolute', left: 14, right: 14, bottom: 22, display: 'flex', gap: 10 })}>
        <button type="button" data-testid="water-got" onClick={() => answer(true)} style={css({ ...pill, background: COLOR.ink, color: COLOR.white, border: 'none' })}>Got it</button>
        <button type="button" data-testid="water-not" onClick={() => answer(false)} style={css({ ...pill, background: 'transparent', color: COLOR.ink, border: `1.5px solid ${COLOR.ink}` })}>Not yet</button>
      </div>
    </Card>
  );
}

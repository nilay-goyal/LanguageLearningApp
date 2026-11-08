// Popup · Journey (V10Journey.dc.html): one long level map the learner scrolls, opening at their level. A header
// stays pinned with the level, stage, streak and the bar to the next level; a black Resume button sits above the nav.
import { useEffect, useRef, useState } from 'preact/hooks';
import { levelInfo, minutesLeft, type Progress, STAGE_NAMES, starsOf, streakNow, type Stage } from '../progress';
import { CircleButton, COLOR, css, FONT, MascotHead, PlayIcon } from '../ui';
import { layoutMap, type MapNode, stageTitle } from './journeyLayout';

/** Each stage's colour: its world on the map, and its chip in the header. */
const STAGE_COLOUR: Record<Stage, string> = { seed: COLOR.sun, sprout: COLOR.leaf, bud: COLOR.lilac, bloom: COLOR.pink, full: COLOR.coral };

const lookOf = (kind: MapNode['kind']) => {
  switch (kind) {
    case 'done':
      return { background: COLOR.sun, border: `3px solid ${COLOR.ink}`, borderBottomWidth: 7 };
    case 'current':
      return { background: COLOR.tangerine, border: `3px solid ${COLOR.ink}`, borderBottomWidth: 8 };
    case 'next':
      return { background: COLOR.cream, border: `3px solid ${COLOR.ink}`, borderBottomWidth: 7 };
    default:
      return { background: 'rgba(255,255,255,0.35)', border: '3px solid rgba(18,18,18,0.6)', borderBottomWidth: 7 };
  }
};

const STAR = [
  'M7 1l1.6 3.4 3.7.4-2.8 2.5.8 3.7L7 9.2 3.7 11l.8-3.7L1.7 4.8l3.7-.4z',
  'M20 0l1.8 3.8 4.2.5-3.1 2.9.8 4.1L20 9.3l-3.7 2 .8-4.1L14 4.3l4.2-.5z',
  'M33 1l1.6 3.4 3.7.4-2.8 2.5.8 3.7L33 9.2 29.7 11l.8-3.7-2.8-2.5 3.7-.4z',
];

const WORDS = ['No', 'One', 'Two', 'Three'];

export interface JourneyProps {
  progress: Progress;
  now: number;
  languageName: string;
  /** The Resume button's label and what it does. */
  resumeLabel: string;
  onResume: () => void;
  /** The progress bar was pressed: open the forecast. */
  onForecast: () => void;
}

export function Journey({ progress: p, now, languageName, resumeLabel, onResume, onForecast }: JourneyProps) {
  const info = levelInfo(p.totalSecs);
  const map = layoutMap(info.level);
  const left = minutesLeft(info);
  const scroller = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<number | null>(null);

  // The map opens with the learner's level in view.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = Math.max(0, map.currentY - 300);
    // Only when the popup opens, not each time the numbers change.
  }, []);

  const tipText = (level: number): [string, string] => {
    if (level < info.level) {
      const stars = starsOf(p, level);
      return [`Level ${level}.`, stars === 3 ? 'Done. Three stars for watching on your goal days.' : `Done. ${WORDS[stars] ?? stars} of three stars. Hit your goal on the day you reach a level, and ace a quick check, for the rest.`];
    }
    if (level === info.level) return [`Level ${level}.`, `You're here. ${left} more minutes of ${languageName} gets you to ${level + 1}.`];
    if (level === info.level + 1) return [`Level ${level}.`, `${left} minutes away.${left <= 45 ? ' One episode does it.' : ''}`];
    return [`Level ${level}.`, 'Locked. Keep watching to reach it.'];
  };
  const kindOf = (n: MapNode) => (n.kind === 'done' ? ', done' : n.kind === 'current' ? ', you are here' : n.kind === 'next' ? `, ${left} minutes away` : ', locked');

  return (
    <section data-testid="tab-journey-card" className="on-dark" style={css({ width: 360, height: 600, boxSizing: 'border-box', borderRadius: 24, position: 'relative', overflow: 'hidden', isolation: 'isolate', fontFamily: FONT.body, background: COLOR.cobalt, color: COLOR.white })}>
      <div style={css({ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 3, padding: '14px 16px 12px', background: COLOR.cobalt, borderBottom: `2px solid ${COLOR.ink}` })}>
        <div style={css({ display: 'flex', alignItems: 'center', gap: 10 })}>
          <span data-testid="journey-level" style={css({ fontFamily: FONT.display, fontSize: 30, fontWeight: 700, letterSpacing: '-1.2px' })}>Level {info.level}</span>
          <span data-testid="journey-stage" style={css({ background: STAGE_COLOUR[info.stage], color: COLOR.ink, border: `2px solid ${COLOR.ink}`, borderRadius: 999, padding: '1px 10px 3px', fontFamily: FONT.display, fontSize: 14, fontWeight: 700 })}>{STAGE_NAMES[info.stage]}</span>
          <span style={css({ flex: 1 })} />
          <span aria-label={`${streakNow(p, now)} day streak`} style={css({ display: 'flex', alignItems: 'center', gap: 4, fontFamily: FONT.display, fontSize: 17, fontWeight: 700 })}>
            <svg width="16" height="18" viewBox="0 0 20 24" aria-hidden="true">
              <path d="M10 1c2 5 8 7 8 13.5a8 8 0 0 1-16 0c0-3.6 2-5.6 4-7.3 0 2.6 1.5 4 3 4C8.4 8 8.2 4.6 10 1z" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="1.6" />
            </svg>
            <span data-testid="journey-streak">{streakNow(p, now)}</span>
          </span>
        </div>
        <button type="button" className="b" data-testid="journey-forecast" aria-label={`${left} min to ${info.level + 1}. See when you could watch without subtitles`} onClick={onForecast} style={css({ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, width: '100%', padding: 0, background: 'transparent', border: 'none', color: COLOR.white, fontFamily: FONT.body, cursor: 'pointer' })}>
          <span style={css({ flex: 1, height: 14, borderRadius: 7, background: 'rgba(255,255,255,0.2)', border: `2px solid ${COLOR.ink}`, overflow: 'hidden' })}>
            <span style={css({ display: 'block', width: `${Math.round(info.fraction * 100)}%`, height: '100%', background: COLOR.sun, borderRight: info.fraction > 0 ? `2px solid ${COLOR.ink}` : 'none' })} />
          </span>
          <span data-testid="journey-left" style={css({ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' })}>{left} min to {info.level + 1}</span>
        </button>
      </div>

      <div ref={scroller} tabIndex={0} aria-label="Level map. Scroll to see more levels" data-testid="level-map" style={css({ position: 'absolute', inset: 0, overflowY: 'auto', scrollbarWidth: 'none' })}>
        <div style={css({ position: 'relative', height: map.height })}>
          {map.worlds.map((w) => (
            <div key={w.stage}>
              <div aria-hidden="true" style={css({ position: 'absolute', left: 0, right: 0, top: w.top, height: w.height, background: STAGE_COLOUR[w.stage], opacity: w.stage === 'bud' || w.stage === 'bloom' || w.stage === 'full' ? 0.35 : 0.3 })} />
              <div data-testid={`world-${w.stage}`} style={css({ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: w.signTop, display: 'flex', flexDirection: 'column', alignItems: 'center', background: STAGE_COLOUR[w.stage], color: COLOR.ink, border: `2.5px solid ${COLOR.ink}`, borderRadius: 18, padding: '5px 14px', zIndex: 2, whiteSpace: 'nowrap' })}>
                <span style={css({ fontFamily: FONT.display, fontSize: 17, fontWeight: 700, letterSpacing: '-0.3px' })}>{w.name}</span>
                <span style={css({ fontSize: 11, fontWeight: 600 })}>{w.sub}</span>
              </div>
            </div>
          ))}
          <svg width="360" height={map.height} viewBox={`0 0 360 ${map.height}`} aria-hidden="true" style={css({ position: 'absolute', left: 0, top: 0 })}>
            <path d={map.trail} stroke={COLOR.white} stroke-opacity="0.7" stroke-width="8" stroke-linecap="round" stroke-dasharray="0.1 18" fill="none" />
          </svg>
          {map.chests.map((c) => (
            <div key={c.level} data-testid={`chest-${c.level}`} style={css({ position: 'absolute', left: c.left, top: c.top, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, zIndex: 2 })}>
              <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true">
                <rect x="3" y="14" width="38" height="23" rx="5" fill={COLOR.tangerine} stroke={COLOR.ink} stroke-width="2.5" />
                <path d="M3 18 C3 6 41 6 41 18" fill={COLOR.pink} stroke={COLOR.ink} stroke-width="2.5" />
                <rect x="18" y="16" width="8" height="10" rx="2" fill={COLOR.sun} stroke={COLOR.ink} stroke-width="2" />
              </svg>
              <span style={css({ fontSize: 10, fontWeight: 700, background: COLOR.ink, color: COLOR.white, borderRadius: 999, padding: '2px 7px', whiteSpace: 'nowrap' })}>{c.label}</span>
            </div>
          ))}
          {map.nodes.map((n) => {
            const look = lookOf(n.kind);
            const stars = n.kind === 'done' ? starsOf(p, n.level) : 0;
            return (
              <div key={n.level}>
                <button
                  type="button"
                  className="b"
                  data-testid={`level-${n.level}`}
                  data-kind={n.kind}
                  aria-label={`Level ${n.level}${kindOf(n)}${n.reward ? `. Unlocks ${n.reward}` : ''}`}
                  onClick={() => setTip(n.level)}
                  style={css({ position: 'absolute', left: Math.round(n.x - n.size / 2), top: Math.round(n.y - n.size / 2), width: n.size, height: n.size, boxSizing: 'border-box', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, fontFamily: FONT.body, color: COLOR.ink, zIndex: 2, ...look })}
                >
                  {n.kind === 'locked' ? (
                    <svg width="16" height="16" viewBox="0 0 22 22" aria-hidden="true"><path d="M7 10V7a4 4 0 0 1 8 0v3M5 10h12v9H5z" stroke={COLOR.ink} stroke-width="2.4" fill="none" stroke-linejoin="round" /></svg>
                  ) : (
                    <span style={css({ fontFamily: FONT.display, fontSize: n.kind === 'current' ? 26 : 20, fontWeight: 700 })}>{n.level}</span>
                  )}
                </button>
                {n.kind === 'done' && (
                  <div data-testid={`stars-${n.level}`} data-stars={stars} aria-hidden="true" style={css({ position: 'absolute', left: Math.round(n.x - 20), top: Math.round(n.y + 30), zIndex: 2 })}>
                    <svg width="40" height="14" viewBox="0 0 40 14">
                      <g stroke={COLOR.ink} stroke-width="1.4" stroke-linejoin="round">
                        {STAR.map((d, i) => <path key={i} d={d} fill={i < stars ? COLOR.sun : 'rgba(255,255,255,0.3)'} />)}
                      </g>
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
          <div aria-hidden="true" style={css({ position: 'absolute', left: Math.round(map.you.left), top: Math.round(map.you.top), display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 3, pointerEvents: 'none' })}>
            <div data-testid="journey-bubble" style={css({ background: COLOR.cream, color: COLOR.ink, border: `2px solid ${COLOR.ink}`, borderRadius: 16, padding: '5px 10px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', marginBottom: 2 })}>{left} min to go</div>
            <svg width="62" height="62" viewBox="30 24 160 160"><MascotHead stage={info.stage} wearing={p.wearing} /></svg>
          </div>
        </div>
      </div>

      {tip !== null && (
        <div aria-live="polite" data-testid="journey-tip" style={css({ position: 'absolute', left: 16, right: 16, bottom: 156, zIndex: 4, background: COLOR.cream, color: COLOR.ink, border: `2px solid ${COLOR.ink}`, borderRadius: 20, padding: '10px 14px', fontSize: 13 })}>
          <b>{tipText(tip)[0]}</b> {tipText(tip)[1]}
        </div>
      )}
      <div style={css({ position: 'absolute', left: 14, right: 14, bottom: 84, zIndex: 4 })}>
        <CircleButton label={resumeLabel} sub={`${left} min gets you to Level ${info.level + 1}`} onClick={onResume} circle={COLOR.tangerine} icon={<PlayIcon size={14} />} testId="journey-resume" />
      </div>
      {/* The stage name is also spelled out for screen readers, which can't see the chip's colour. */}
      <span style={css({ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' })}>{stageTitle(info.stage)} stage</span>
    </section>
  );
}

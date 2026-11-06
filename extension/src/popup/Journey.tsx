// Popup · Journey (V3Journey.dc.html): level, the five flower stages along a winding path, and three totals.
import {
  hoursToLevel,
  knownNow,
  levelInfo,
  type Progress,
  type Stage,
  STAGE_NAMES,
  STAGE_STARTS,
  understoodPct,
} from '../progress';
import { COLOR, css, FONT, MascotHead } from '../ui';
import { Card } from './common';

const ORDER: Stage[] = ['seed', 'sprout', 'bud', 'bloom', 'full'];

/** Each stage's spot on the path and where its label goes (the design's coordinates). */
const NODES: Record<Stage, { x: number; y: number; side: 'start' | 'end'; labelX: number; titleY: number; range: string; future?: string }> = {
  seed: { x: 250, y: 326, side: 'end', labelX: 222, titleY: 322, range: 'Lvl 1–4' },
  sprout: { x: 100, y: 265, side: 'start', labelX: 130, titleY: 262, range: 'Lvl 5–9' },
  bud: { x: 240, y: 195, side: 'end', labelX: 178, titleY: 188, range: 'Lvl 10–19' },
  bloom: { x: 90, y: 110, side: 'start', labelX: 126, titleY: 106, range: 'Lvl 20', future: 'Lvl 20 · headphones' },
  full: { x: 270, y: 40, side: 'end', labelX: 236, titleY: 36, range: 'Lvl 30', future: 'Lvl 30 · gold captions' },
};

/** The four stretches of path between the five stages. */
const SEGMENTS = [
  'M250 330 C250 300 100 300 100 265',
  'M100 265 C100 225 240 235 240 195',
  'M240 195 C240 150 90 160 90 110',
  'M90 110 C90 70 270 80 270 40',
];

const sans = 'Inter, sans-serif';
const display = 'Bricolage Grotesque, sans-serif';

function Done({ x, y, sprout }: { x: number; y: number; sprout?: boolean }) {
  if (sprout) {
    return (
      <g>
        <circle cx={x} cy={y} r="20" fill={COLOR.leaf} stroke={COLOR.ink} stroke-width="3" />
        <path d={`M${x} ${y + 11} V${y - 7} M${x} ${y + 1} C${x - 6} ${y - 5} ${x - 12} ${y - 4} ${x - 13} ${y + 1} C${x - 8} ${y + 5} ${x - 3} ${y + 5} ${x} ${y + 1}Z M${x} ${y - 3} C${x + 6} ${y - 10} ${x + 12} ${y - 9} ${x + 13} ${y - 4} C${x + 8} ${y} ${x + 3} ${y} ${x} ${y - 3}Z`} stroke={COLOR.ink} stroke-width="2" fill={COLOR.cream} stroke-linejoin="round" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={x} cy={y} r="17" fill={COLOR.sun} stroke={COLOR.ink} stroke-width="3" />
      <path d={`M${x - 7} ${y} l5 5 9-10`} stroke={COLOR.ink} stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    </g>
  );
}

function Future({ x, y, star }: { x: number; y: number; star?: boolean }) {
  const n = star ? 8 : 6;
  const dist = star ? 20 : 17;
  const r = star ? 10 : 12;
  const ring = Array.from({ length: n }, (_, i) => ({ cx: Math.round((x + Math.cos((i * 2 * Math.PI) / n) * dist) * 10) / 10, cy: Math.round((y + Math.sin((i * 2 * Math.PI) / n) * dist) * 10) / 10 }));
  return (
    <g>
      <g fill="none" stroke={COLOR.white} stroke-opacity="0.7" stroke-width="2" stroke-dasharray="3 3">{ring.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={r} />)}</g>
      <circle cx={x} cy={y} r={star ? 12 : 12} fill={COLOR.cobalt} />
      {star ? (
        <path d={`M${x} ${y - 8} l2.3 4.8 5.2.6-3.9 3.6 1 5.1-4.6-2.6-4.6 2.6 1-5.1-3.9-3.6 5.2-.6z`} fill={COLOR.sun} />
      ) : (
        <path d={`M${x - 4} ${y - 2} v-3 a4 4 0 0 1 8 0 v3 M${x - 6} ${y - 2} h12 v8 h-12z`} stroke={COLOR.white} stroke-width="1.8" fill="none" stroke-linejoin="round" />
      )}
    </g>
  );
}

export function Journey({ progress: p, now }: { progress: Progress; now: number }) {
  const info = levelInfo(p.xp);
  const here = ORDER.indexOf(info.stage);
  const next = ORDER[here + 1];
  const pct = understoodPct(p, now);
  const k = 0.58;

  return (
    <Card background={COLOR.cobalt} color={COLOR.white} testId="tab-journey-card">
      <div style={css({ padding: '16px 20px 0' })}>
        <div style={css({ fontSize: 13, fontWeight: 600, opacity: 0.85 })}>Your French journey</div>
        <h1 data-testid="journey-level" style={css({ margin: '4px 0 0', fontFamily: FONT.display, fontSize: 52, fontWeight: 700, lineHeight: 1, letterSpacing: '-2px' })}>
          Lvl {info.level}{' '}
          <span style={css({ display: 'inline-block', verticalAlign: 'middle', background: COLOR.sun, color: COLOR.ink, borderRadius: 999, padding: '2px 14px 4px', fontSize: 26, letterSpacing: '-0.6px', transform: 'rotate(-4deg)', marginLeft: 4 })}>
            {STAGE_NAMES[info.stage]}
          </span>
        </h1>
        <div style={css({ marginTop: 12, height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' })}>
          <div style={css({ width: `${Math.round(info.fraction * 100)}%`, height: '100%', borderRadius: 6, background: COLOR.sun })} />
        </div>
        <div style={css({ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 })}>
          <span data-testid="journey-xp">{info.into} / {info.needs} XP</span>
          <span>{next ? `${STAGE_NAMES[next]} in ~${Math.max(1, Math.round(hoursToLevel(p.xp, STAGE_STARTS[next])))} h of watching` : "You're in full bloom"}</span>
        </div>
      </div>

      <svg width="360" height="330" viewBox="0 0 360 340" role="img" aria-label={`Your path: ${ORDER.map((s, i) => `${STAGE_NAMES[s]} ${i < here ? 'done' : i === here ? `is where you are, level ${info.level}` : `unlocks at level ${STAGE_STARTS[s]}`}`).join(', ')}`} style={css({ position: 'absolute', left: 0, top: 140 })}>
        <path d="M250 330 C250 300 100 300 100 265 C100 225 240 235 240 195 C240 150 90 160 90 110 C90 70 270 80 270 40" stroke={COLOR.white} stroke-opacity="0.14" stroke-width="30" fill="none" stroke-linecap="round" />
        {SEGMENTS.map((d, i) =>
          i < here ? (
            <path key={i} d={d} stroke={COLOR.sun} stroke-width="4" fill="none" stroke-linecap="round" />
          ) : (
            <path key={i} d={d} stroke={COLOR.white} stroke-opacity="0.7" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="2 8" />
          ),
        )}

        {ORDER.map((stage, i) => {
          const n = NODES[stage];
          const anchor = n.side === 'end' ? 'end' : 'start';
          const state = i < here ? 'done' : i === here ? 'here' : 'future';
          const sub = state === 'done' ? `${n.range} · done` : n.future ?? n.range;
          return (
            <g key={stage} data-testid={`stage-${stage}`} data-state={state}>
              {state === 'done' && <Done x={n.x} y={n.y} sprout={stage === 'sprout'} />}
              {state === 'future' && <Future x={n.x} y={n.y} star={stage === 'full'} />}
              {state === 'here' && (
                <g>
                  <circle cx={n.x} cy={n.y} r="54" fill={COLOR.white} fill-opacity="0.16" />
                  <path d={`M${n.x} ${n.y + 41} V${n.y + 17}`} stroke={COLOR.ink} stroke-width="3.5" stroke-linecap="round" />
                  <g transform={`translate(${n.x - 110 * k} ${n.y - 3 - 110 * k}) scale(${k})`}><MascotHead stage={stage} wearing={p.wearing} /></g>
                </g>
              )}
              {state === 'here' ? (
                <>
                  <text x={n.labelX} y={n.titleY} text-anchor={anchor} font-family={display} font-size="22" font-weight="700" fill={COLOR.white}>{STAGE_NAMES[stage]}</text>
                  <rect x={anchor === 'end' ? n.labelX - 82 : n.labelX} y={n.titleY + 8} width="82" height="22" rx="11" fill={COLOR.sun} />
                  <text x={anchor === 'end' ? n.labelX - 41 : n.labelX + 41} y={n.titleY + 23} text-anchor="middle" font-family={sans} font-size="11" font-weight="700" fill={COLOR.ink}>you're here</text>
                </>
              ) : (
                <>
                  <text x={n.labelX} y={n.titleY} text-anchor={anchor} font-family={display} font-size="17" font-weight="700" fill={COLOR.white}>{STAGE_NAMES[stage]}</text>
                  <text x={n.labelX} y={n.titleY + 15} text-anchor={anchor} font-family={sans} font-size="11" fill={COLOR.white} fill-opacity="0.8">{sub}</text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      <div style={css({ position: 'absolute', left: 14, right: 14, bottom: 82, display: 'flex', gap: 6 })}>
        {[
          { v: String(knownNow(p)), l: 'words', id: 'words' },
          { v: pct === null ? '–' : `${pct}%`, l: 'understood', id: 'understood' },
          { v: `${Math.round(p.totalSecs / 360) / 10} h`, l: 'watched', id: 'watched' },
        ].map((t) => (
          <span key={t.id} data-testid={`total-${t.id}`} style={css({ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.14)', borderRadius: 999, padding: '6px 0', fontSize: 12 })}>
            <b style={css({ fontFamily: FONT.display, fontSize: 15 })}>{t.v}</b> {t.l}
          </span>
        ))}
      </div>
    </Card>
  );
}

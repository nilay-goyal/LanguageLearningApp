// Where everything goes on the Journey level map (V10Journey.dc.html): one long map the learner scrolls, level 1 at
// the bottom and higher levels going up, the circles weaving left and right, in coloured worlds, one per stage.
// The numbers are the design's. The map is drawn up to 13 levels past the learner's own.
import { STAGE_NAMES, STAGE_STARTS, type Stage } from '../progress/levels';
import { CATALOG } from '../progress/wardrobe';

export const STEP = 92;
export const HEAD = 120;
/** The design draws up to level 24 with the learner on 11. */
export const MIN_TOP = 24;
export const LOOKAHEAD = 13;

export interface WorldInfo {
  stage: Stage;
  name: string;
  sub: string;
  from: number;
  /** The last level of the stage, or null for the last stage, which has no end. */
  to: number | null;
}

/**
 * The first three names and lines are the design's. "Bloom Orchard" and "Full Bloom Peak" are not drawn yet, so
 * their names and lines are guesses to replace with the designer's own.
 */
export const WORLDS: WorldInfo[] = [
  { stage: 'seed', name: 'Seed Field', sub: 'Levels 1 to 4 · you pick out single words', from: 1, to: 4 },
  { stage: 'sprout', name: 'Sprout Meadow', sub: 'Levels 5 to 14 · you catch common phrases', from: 5, to: 14 },
  { stage: 'bud', name: 'Bud Garden', sub: 'Levels 15 to 39 · you follow simple scenes', from: 15, to: 39 },
  { stage: 'bloom', name: 'Bloom Orchard', sub: 'Levels 40 to 99 · you follow most scenes', from: 40, to: 99 },
  { stage: 'full', name: 'Full Bloom Peak', sub: 'Levels 100 and up · you follow almost everything', from: 100, to: null },
];

export const stageTitle = (stage: Stage): string => STAGE_NAMES[stage];

export type NodeKind = 'done' | 'current' | 'next' | 'locked';

export interface MapNode {
  level: number;
  kind: NodeKind;
  x: number;
  y: number;
  size: number;
  /** What the level unlocks: a wardrobe item or a stage. */
  reward: string | null;
}

export interface MapWorld extends WorldInfo {
  top: number;
  height: number;
  signTop: number;
}

export interface MapChest {
  level: number;
  label: string;
  left: number;
  top: number;
}

export interface MapLayout {
  top: number;
  height: number;
  nodes: MapNode[];
  worlds: MapWorld[];
  chests: MapChest[];
  trail: string;
  /** Where the flower stands on the current level, and where the map should open scrolled to. */
  you: { left: number; top: number };
  currentY: number;
}

export const xOf = (level: number): number => 180 + Math.sin(level * 0.9) * 92;

/** The highest level drawn: always a screenful past the learner. */
export const topLevel = (current: number): number => Math.max(MIN_TOP, current + LOOKAHEAD);

/** Extra room under the last level of each stage, where the next world's sign sits. */
const gapAfter = (level: number): number => (Object.values(STAGE_STARTS).some((start) => start > 1 && level === start - 1) ? 70 : 0);

export function layoutMap(current: number): MapLayout {
  const top = topLevel(current);
  const ys = new Map<number, number>();
  let y = HEAD + 40;
  for (let l = top; l >= 1; l--) {
    ys.set(l, y);
    y += STEP + gapAfter(l);
  }
  const height = y + 150;

  const nodes: MapNode[] = [];
  let trail = '';
  for (let l = top; l >= 1; l--) {
    const x = xOf(l);
    const yy = ys.get(l)!;
    trail += `${l === top ? 'M' : ' L'}${x.toFixed(0)} ${yy}`;
    const kind: NodeKind = l < current ? 'done' : l === current ? 'current' : l === current + 1 ? 'next' : 'locked';
    const item = CATALOG.find((i) => i.level === l);
    const stageStart = (Object.entries(STAGE_STARTS) as [Stage, number][]).find(([, start]) => start === l && l > 1);
    nodes.push({ level: l, kind, x, y: yy, size: kind === 'current' ? 74 : 58, reward: item ? item.name.toLowerCase() : stageStart ? `${STAGE_NAMES[stageStart[0]]} stage` : null });
  }

  // Only the worlds the map reaches, each from its first drawn level up to where the next begins.
  const worlds: MapWorld[] = WORLDS.filter((w) => w.from <= top).map((w) => {
    const first = Math.min(w.to ?? top, top);
    const isTop = w.from <= top && (w.to === null || w.to >= top);
    const worldTop = isTop ? 0 : ys.get(first)! - 70;
    const isBottom = w.from === 1;
    const bottom = isBottom ? height : ys.get(w.from)! + STEP / 2 + 20;
    return { ...w, top: worldTop, height: bottom - worldTop, signTop: isTop ? ys.get(top)! - 104 : ys.get(first)! - 64 };
  });

  const chests: MapChest[] = CATALOG.filter((i) => i.level !== undefined && i.level <= top).map((i) => {
    const x = xOf(i.level!);
    return { level: i.level!, label: i.name, left: x > 180 ? x - 112 : x + 44, top: ys.get(i.level!)! - 26 };
  });

  const cx = xOf(current);
  return { top, height, nodes, worlds, chests, trail, you: { left: cx - 31, top: ys.get(current)! - 128 }, currentY: ys.get(current)! };
}

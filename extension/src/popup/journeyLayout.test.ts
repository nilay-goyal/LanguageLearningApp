import { describe, expect, it } from 'vitest';
import { HEAD, layoutMap, MIN_TOP, STEP, topLevel, WORLDS, xOf } from './journeyLayout';

describe('the level map layout', () => {
  it('draws up to level 24 for a learner on level 11, and a screenful past anyone higher', () => {
    expect(topLevel(11)).toBe(MIN_TOP);
    expect(layoutMap(11).top).toBe(24);
    expect(topLevel(30)).toBe(43);
  });

  it('puts level 1 at the bottom and higher levels above, 92px apart with room for each world sign', () => {
    const { nodes, height } = layoutMap(11);
    const y = (l: number) => nodes.find((n) => n.level === l)!.y;
    expect(y(24)).toBe(HEAD + 40);
    expect(y(23) - y(24)).toBe(STEP);
    // Extra room where a stage ends, going down: after levels 14 and 4.
    expect(y(13) - y(14)).toBe(STEP + 70);
    expect(y(3) - y(4)).toBe(STEP + 70);
    expect(y(14) - y(15)).toBe(STEP);
    expect(height).toBeGreaterThan(y(1));
  });

  it('marks each level done, current, next or locked, and makes the current one bigger', () => {
    const { nodes } = layoutMap(11);
    const kind = (l: number) => nodes.find((n) => n.level === l)!;
    expect(kind(10).kind).toBe('done');
    expect(kind(11)).toMatchObject({ kind: 'current', size: 74 });
    expect(kind(12).kind).toBe('next');
    expect(kind(13).kind).toBe('locked');
    expect(kind(10).size).toBe(58);
  });

  it('weaves the circles left and right on the design curve, inside the 360px width', () => {
    for (const n of layoutMap(11).nodes) {
      expect(n.x).toBeCloseTo(xOf(n.level), 5);
      expect(n.x - n.size / 2).toBeGreaterThanOrEqual(0);
      expect(n.x + n.size / 2).toBeLessThanOrEqual(360);
    }
  });

  it('puts chests at 13, 18 and 22 for sunglasses, party hat and crown, and says what a level unlocks', () => {
    const map = layoutMap(11);
    expect(map.chests.map((c) => [c.level, c.label])).toEqual(expect.arrayContaining([[13, 'Sunglasses'], [18, 'Party hat'], [22, 'Crown']]));
    expect(map.chests.some((c) => c.level === 40)).toBe(false);
    const node = (l: number) => map.nodes.find((n) => n.level === l)!;
    expect(node(13).reward).toBe('sunglasses');
    expect(node(15).reward).toBe('Bud stage');
    expect(node(14).reward).toBeNull();
    // Headphones appear once the map reaches level 40.
    expect(layoutMap(30).chests.some((c) => c.level === 40 && c.label === 'Headphones')).toBe(true);
  });

  it('shows the worlds the map reaches, each with its own sign and band', () => {
    const map = layoutMap(11);
    expect(map.worlds.map((w) => w.name)).toEqual(['Seed Field', 'Sprout Meadow', 'Bud Garden']);
    expect(map.worlds.at(-1)!.height).toBeGreaterThan(0);
    // The top world starts at the top of the map and the bottom one runs to its end.
    const bud = map.worlds.find((w) => w.stage === 'bud')!;
    expect(bud.top).toBe(0);
    const seed = map.worlds.find((w) => w.stage === 'seed')!;
    expect(seed.top + seed.height).toBe(map.height);
    expect(layoutMap(30).worlds.map((w) => w.stage)).toEqual(['seed', 'sprout', 'bud', 'bloom']);
    expect(WORLDS.map((w) => w.stage)).toEqual(['seed', 'sprout', 'bud', 'bloom', 'full']);
  });

  it('stands the flower above the current level', () => {
    const map = layoutMap(11);
    expect(map.you.top).toBe(map.currentY - 128);
    expect(map.you.left).toBeCloseTo(xOf(11) - 31, 5);
  });
});

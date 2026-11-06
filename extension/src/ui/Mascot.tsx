// The flower mascot. The petal count shows the stage (Seed, Sprout, Bud 4, Bloom 6, Full bloom 8) and
// accessories are overlays. All coordinates are in the Wardrobe screen's 220-unit frame, with the face centred
// on (110, 110). Every screen that shows the mascot uses this same frame so accessories fit everywhere.
import type { ComponentChildren } from 'preact';
import { FlowerShape } from './shapes';
import { COLOR } from './tokens';

export type Stage = 'seed' | 'sprout' | 'bud' | 'bloom' | 'full';
export type AccessoryId = 'beret' | 'sunglasses' | 'partyHat' | 'scarf' | 'crown' | 'headphones';
export type Slot = 'hat' | 'eyes' | 'neck';

export const ACCESSORY_SLOT: Record<AccessoryId, Slot> = {
  beret: 'hat',
  sunglasses: 'eyes',
  partyHat: 'hat',
  scarf: 'neck',
  crown: 'hat',
  headphones: 'hat',
};

export type Wearing = Partial<Record<Slot, AccessoryId | null>>;

/** Seed and Sprout have no petals yet: a round face, and for Sprout two green leaves on top. */
const STAGE_PETALS: Record<Stage, 0 | 4 | 6 | 8> = { seed: 0, sprout: 0, bud: 4, bloom: 6, full: 8 };

/** Flower stage from a level: Seed 1-4, Sprout 5-9, Bud 10-19, Bloom 20-29, Full bloom 30 and up. */
export function stageForLevel(level: number): Stage {
  return level >= 30 ? 'full' : level >= 20 ? 'bloom' : level >= 10 ? 'bud' : level >= 5 ? 'sprout' : 'seed';
}

const ink = COLOR.ink;

/** Each accessory drawn in the frame, plus the box used when it is shown alone as an icon. */
const PARTS: Record<AccessoryId, { layer: 'behind' | 'front'; draw: () => ComponentChildren; icon: { w: number; h: number; box: string } }> = {
  headphones: {
    layer: 'behind',
    draw: () => <path d="M58 112 C58 22 162 22 162 112" stroke={ink} stroke-width="7" fill="none" stroke-linecap="round" />,
    icon: { w: 46, h: 40, box: '42 30 136 104' },
  },
  sunglasses: {
    layer: 'front',
    draw: () => (
      <g>
        <rect x="80" y="96" width="27" height="19" rx="8" fill={ink} />
        <rect x="113" y="96" width="27" height="19" rx="8" fill={ink} />
        <path d="M106 102 H114" stroke={ink} stroke-width="3" />
        <path d="M85 101 l6 0" stroke={COLOR.white} stroke-width="2.5" stroke-linecap="round" />
        <path d="M118 101 l6 0" stroke={COLOR.white} stroke-width="2.5" stroke-linecap="round" />
      </g>
    ),
    icon: { w: 48, h: 20, box: '78 92 64 26' },
  },
  scarf: {
    layer: 'front',
    draw: () => (
      <g>
        <path d="M120 176 L132 208 L118 210 L110 180Z" fill={COLOR.cobalt} stroke={ink} stroke-width="3" stroke-linejoin="round" />
        <rect x="80" y="164" width="60" height="18" rx="9" fill={COLOR.cobalt} stroke={ink} stroke-width="3" />
        <path d="M94 166 V180 M108 166 V180 M122 166 V180" stroke={COLOR.white} stroke-width="2.5" />
      </g>
    ),
    icon: { w: 46, h: 38, box: '76 160 66 54' },
  },
  beret: {
    layer: 'front',
    draw: () => (
      <g transform="rotate(-12 116 60)">
        <ellipse cx="116" cy="60" rx="36" ry="13" fill={ink} />
        <circle cx="120" cy="45" r="5" fill={ink} />
      </g>
    ),
    icon: { w: 46, h: 30, box: '76 36 84 40' },
  },
  partyHat: {
    layer: 'front',
    draw: () => (
      <g>
        <path d="M90 60 L116 4 L140 56 Z" fill={COLOR.coral} stroke={ink} stroke-width="3" stroke-linejoin="round" />
        <circle cx="108" cy="40" r="3.5" fill={COLOR.white} />
        <circle cx="122" cy="28" r="3.5" fill={COLOR.white} />
        <circle cx="124" cy="46" r="3.5" fill={COLOR.white} />
        <circle cx="116" cy="4" r="7" fill={COLOR.sun} stroke={ink} stroke-width="2.5" />
      </g>
    ),
    icon: { w: 34, h: 44, box: '84 -6 62 70' },
  },
  crown: {
    layer: 'front',
    draw: () => (
      <g>
        <path d="M80 62 L84 26 L100 44 L110 18 L120 44 L136 26 L140 62 Z" fill={COLOR.sun} stroke={ink} stroke-width="3" stroke-linejoin="round" />
        <circle cx="110" cy="52" r="4.5" fill={COLOR.coral} stroke={ink} stroke-width="2" />
      </g>
    ),
    icon: { w: 44, h: 34, box: '76 14 68 52' },
  },
};

/** The headphone ear cups sit in front of the petals, the band behind them. */
const HEADPHONE_CUPS = (
  <g>
    <rect x="46" y="94" width="22" height="36" rx="10" fill={COLOR.cobalt} stroke={ink} stroke-width="3" />
    <rect x="152" y="94" width="22" height="36" rx="10" fill={COLOR.cobalt} stroke={ink} stroke-width="3" />
  </g>
);

/** An accessory shown alone, as in a wardrobe bubble. The icon's band is a little heavier so it reads small. */
export function AccessoryIcon({ id }: { id: AccessoryId }) {
  const { icon } = PARTS[id];
  return (
    <svg width={icon.w} height={icon.h} viewBox={icon.box} aria-hidden="true">
      {id === 'headphones' ? (
        <>
          <path d="M58 112 C58 22 162 22 162 112" stroke={ink} stroke-width="8" fill="none" stroke-linecap="round" />
          {HEADPHONE_CUPS}
        </>
      ) : (
        PARTS[id].draw()
      )}
    </svg>
  );
}

/** The face and accessories as an SVG group, centred on (110, 110) of the 220-unit frame. */
export function MascotHead({ stage = 'bud', wearing = {}, tx = 0, ty = 0 }: { stage?: Stage; wearing?: Wearing; tx?: number; ty?: number }) {
  const worn = (slot: Slot) => wearing[slot] ?? null;
  const hat = worn('hat');
  const eyes = worn('eyes');
  const neck = worn('neck');
  const petals = STAGE_PETALS[stage];
  return (
    <g transform={tx || ty ? `translate(${tx} ${ty})` : undefined}>
      {hat === 'headphones' && PARTS.headphones.draw()}
      {petals === 0 ? (
        <>
          {stage === 'sprout' && (
            <g fill={COLOR.leaf} stroke={ink} stroke-width="2.5" stroke-linejoin="round">
              <path d="M110 76 C100 64 88 66 85 74 C95 81 104 81 110 76Z" />
              <path d="M110 76 C120 64 132 66 135 74 C125 81 116 81 110 76Z" />
            </g>
          )}
          <circle cx="110" cy="110" r="36" fill={ink} stroke={ink} stroke-width="6" />
          <circle cx="110" cy="110" r="36" fill={COLOR.tangerine} />
        </>
      ) : (
        <FlowerShape petals={petals} cx={110} cy={110} />
      )}
      <circle cx="97" cy="106" r="9" fill={COLOR.white} stroke={ink} stroke-width="2.5" />
      <circle cx="99" cy="107" r="4.5" fill={ink} />
      <circle cx="123" cy="106" r="9" fill={COLOR.white} stroke={ink} stroke-width="2.5" />
      <circle cx="125" cy="107" r="4.5" fill={ink} />
      <path d="M100 122 Q110 132 120 122" stroke={ink} stroke-width="3" fill="none" stroke-linecap="round" />
      <circle cx="87" cy="121" r="4.5" fill={COLOR.pink} />
      <circle cx="133" cy="121" r="4.5" fill={COLOR.pink} />
      {eyes && PARTS[eyes].draw()}
      {neck && PARTS[neck].draw()}
      {hat === 'headphones' && HEADPHONE_CUPS}
      {hat && hat !== 'headphones' && PARTS[hat].draw()}
    </g>
  );
}

/** The mascot on its own, standing on a patch of ground, as on the Wardrobe screen. */
export function Mascot({ stage = 'bud', wearing = {}, size = 210, label }: { stage?: Stage; wearing?: Wearing; size?: number; label?: string }) {
  return (
    <svg
      width={size}
      height={Math.round((size * 230) / 220)}
      viewBox="0 0 220 230"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <ellipse cx="110" cy="208" rx="70" ry="12" fill={COLOR.cream} stroke={ink} stroke-width="3" />
      <path d="M110 206 V160" stroke={ink} stroke-width="4" stroke-linecap="round" />
      <path d="M110 190 C100 178 88 180 85 188 C95 195 104 195 110 190Z" fill={COLOR.leaf} stroke={ink} stroke-width="2.5" stroke-linejoin="round" />
      <MascotHead stage={stage} wearing={wearing} />
    </svg>
  );
}

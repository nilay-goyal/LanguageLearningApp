// Small decorative shapes, lifted out of the screen files so every screen draws them the same way.
import { COLOR } from './tokens';

/** A four-point star. White with an ink outline, or solid ink. Centered on (cx, cy) in its parent SVG. */
export function SparkleShape({ cx, cy, r = 12, variant = 'outline' }: { cx: number; cy: number; r?: number; variant?: 'outline' | 'solid' }) {
  const k = r / 12;
  const d = 'M0 -12 C1 -4 4 -1 12 0 C4 1 1 4 0 12 C-1 4 -4 1 -12 0 C-4 -1 -1 -4 0 -12Z';
  return (
    <path
      d={d}
      transform={`translate(${cx} ${cy}) scale(${k})`}
      fill={variant === 'solid' ? COLOR.ink : COLOR.white}
      {...(variant === 'outline' ? { stroke: COLOR.ink, 'stroke-width': 2 / k, 'stroke-linejoin': 'round' as const } : {})}
    />
  );
}

export function Sparkle({ size = 24, variant = 'outline' }: { size?: number; variant?: 'outline' | 'solid' }) {
  return (
    <svg width={size} height={size} viewBox="-14 -14 28 28" aria-hidden="true">
      <SparkleShape cx={0} cy={0} variant={variant} />
    </svg>
  );
}

/** A heart with a coral fill and an ink outline. Drawn around (cx, cy), about 16 wide. */
export function HeartShape({ cx, cy, fill = COLOR.coral }: { cx: number; cy: number; fill?: string }) {
  return (
    <path
      d="M-8 -3 C-8 -9 0 -9 0 -4 C0 -9 8 -9 8 -3 C8 3 0 7 0 10 C0 7 -8 3 -8 -3Z"
      transform={`translate(${cx} ${cy})`}
      fill={fill}
      stroke={COLOR.ink}
      stroke-width="1.6"
    />
  );
}

export function Heart({ size = 20, fill }: { size?: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="-10 -11 20 23" aria-hidden="true">
      <HeartShape cx={0} cy={0} fill={fill} />
    </svg>
  );
}

/**
 * A flower made of overlapping circles. The outline uses the handoff's three-layer trick:
 * the same circles in ink with a thick stroke, then the fill colour on top.
 * Drawn around (cx, cy) in a 220-unit frame, scaled by `scale`.
 */
export function FlowerShape({
  petals,
  cx,
  cy,
  scale = 1,
  fill = COLOR.tangerine,
  outline = 6,
}: {
  petals: 4 | 6 | 8;
  cx: number;
  cy: number;
  scale?: number;
  fill?: string;
  outline?: number;
}) {
  // 4 petals are the approved Bud. The other counts follow the same recipe, with the petals a little
  // smaller as there are more of them.
  const petalR = petals === 4 ? 30 : petals === 6 ? 25 : 21;
  const dist = petals === 4 ? 34 : petals === 6 ? 38 : 42;
  const centerR = petals === 4 ? 36 : petals === 6 ? 34 : 32;
  const circles = Array.from({ length: petals }, (_, i) => {
    const a = (i * 2 * Math.PI) / petals - Math.PI / 2;
    return { x: Math.round(Math.cos(a) * dist * 100) / 100, y: Math.round(Math.sin(a) * dist * 100) / 100 };
  });
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <g fill={COLOR.ink} stroke={COLOR.ink} stroke-width={outline}>
        {circles.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={petalR} />)}
      </g>
      <g fill={fill}>
        {circles.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={petalR} />)}
        <circle cx={0} cy={0} r={centerR} />
      </g>
    </g>
  );
}

export function Flower({ petals = 4, size = 48, fill }: { petals?: 4 | 6 | 8; size?: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="-80 -80 160 160" aria-hidden="true">
      <FlowerShape petals={petals} cx={0} cy={0} fill={fill} />
    </svg>
  );
}

/** The currency icon: four bars crossing, in periwinkle on dark and cobalt on light. */
export function Gem({ size = 16, color = COLOR.periwinkle }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <g fill={color}>
        {[0, 45, 90, 135].map((deg) => (
          <rect key={deg} x="8" y="1" width="4" height="18" rx="2" {...(deg ? { transform: `rotate(${deg} 10 10)` } : {})} />
        ))}
      </g>
    </svg>
  );
}

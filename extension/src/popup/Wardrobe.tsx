// Popup · Wardrobe (V3Closet.dc.html): dress the flower with what you own, buy with gems, see what unlocks.
import { useState } from 'preact/hooks';
import { type AccessoryId, CATALOG, levelInfo, type Progress, unlockLabel } from '../progress';
import { AccessoryIcon, COLOR, css, FONT, MascotHead, SparkleShape } from '../ui';
import { Card, GemChip } from './common';

const BUBBLE: Record<AccessoryId, string> = {
  beret: COLOR.white,
  sunglasses: COLOR.sun,
  partyHat: COLOR.pink,
  scarf: COLOR.cream,
  crown: COLOR.tangerine,
  headphones: COLOR.cream,
};

const chip = { fontSize: 11, fontWeight: 700, borderRadius: 999, padding: '3px 9px' };

export interface WardrobeProps {
  progress: Progress;
  onBack: () => void;
  /** Tap an item. Resolves to what to say, such as "Looking good!". */
  onTap: (id: AccessoryId) => Promise<string | undefined>;
}

export function Wardrobe({ progress: p, onBack, onTap }: WardrobeProps) {
  const [message, setMessage] = useState('Tap to try things on');
  const worn = new Set(Object.values(p.wearing).filter(Boolean) as AccessoryId[]);
  const names = CATALOG.filter((i) => worn.has(i.id)).map((i) => i.name.toLowerCase());
  const stage = levelInfo(p.xp).stage;

  return (
    <Card background={COLOR.lilac} testId="tab-wardrobe-card">
      <div style={css({ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 14px 0' })}>
        <button type="button" aria-label="Back to home" data-testid="wardrobe-back" onClick={onBack} style={css({ width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.55)', border: 'none', padding: 0, cursor: 'pointer' })}>
          <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 4L6 9l5 5" stroke={COLOR.ink} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <h1 style={css({ margin: 0, flex: 1, fontFamily: FONT.display, fontSize: 26, fontWeight: 700, letterSpacing: '-0.8px' })}>Wardrobe</h1>
        <GemChip gems={p.gems} />
      </div>

      <div style={css({ position: 'relative', height: 230, display: 'flex', justifyContent: 'center' })}>
        <svg width="210" height="220" viewBox="0 0 220 230" role="img" aria-label={`Your flower wearing: ${names.length ? names.join(', ') : 'nothing'}`} style={css({ marginTop: 6 })} data-testid="wardrobe-flower">
          <ellipse cx="110" cy="208" rx="70" ry="12" fill={COLOR.cream} stroke={COLOR.ink} stroke-width="3" />
          <path d="M110 206 V160" stroke={COLOR.ink} stroke-width="4" stroke-linecap="round" />
          <path d="M110 190 C100 178 88 180 85 188 C95 195 104 195 110 190Z" fill={COLOR.leaf} stroke={COLOR.ink} stroke-width="2.5" stroke-linejoin="round" />
          <MascotHead stage={stage} wearing={p.wearing} />
          <SparkleShape cx={26} cy={52} r={12} />
          <SparkleShape cx={196} cy={129} r={9} variant="solid" />
        </svg>
        <div aria-live="polite" data-testid="wardrobe-message" style={css({ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%) rotate(-2deg)', whiteSpace: 'nowrap', background: COLOR.white, border: `2px solid ${COLOR.ink}`, borderRadius: 16, padding: '5px 12px', fontSize: 12, fontWeight: 600 })}>
          {message}
        </div>
      </div>

      <div style={css({ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', rowGap: 10, padding: '14px 16px 0' })}>
        {CATALOG.map((item) => {
          const owned = p.owned.includes(item.id);
          const on = p.wearing[item.slot] === item.id;
          const unlock = unlockLabel(p, item.id);
          const locked = !owned && item.price === undefined;
          let tag: string;
          let tagStyle: Record<string, string | number>;
          let aria: string;
          if (on) {
            tag = 'Wearing';
            tagStyle = { ...chip, background: COLOR.ink, color: COLOR.white };
            aria = `${item.name}, wearing. Tap to take off`;
          } else if (owned) {
            tag = 'Owned';
            tagStyle = { ...chip, background: 'rgba(255,255,255,0.6)', color: COLOR.ink };
            aria = `${item.name}, owned. Tap to wear`;
          } else if (item.price !== undefined) {
            tag = `◆ ${item.price}`;
            tagStyle = { ...chip, background: COLOR.cobalt, color: COLOR.white };
            aria = `${item.name}, ${item.price} gems`;
          } else {
            tag = unlock ? unlock.text + (unlock.progress ? ` · ${unlock.progress}` : '') : 'Locked';
            tagStyle = { ...chip, background: 'transparent', color: COLOR.ink, border: `1.5px dashed ${COLOR.ink}`, fontWeight: 600 };
            aria = `${item.name}, locked: ${unlock?.text ?? ''}`;
          }
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`item-${item.id}`}
              aria-label={aria}
              onClick={() => void onTap(item.id).then((m) => m && setMessage(m))}
              style={css({ border: 'none', background: 'transparent', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, cursor: 'pointer', fontFamily: FONT.body, color: COLOR.ink })}
            >
              <span
                style={css({
                  position: 'relative',
                  width: 76,
                  height: 76,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: BUBBLE[item.id],
                  ...(on ? { border: `3px solid ${COLOR.ink}`, transform: 'rotate(-4deg)' } : { border: '2px solid rgba(18,18,18,0.25)' }),
                  ...(locked ? { opacity: 0.7 } : {}),
                })}
              >
                <AccessoryIcon id={item.id} />
                {locked && (
                  <span style={css({ position: 'absolute', right: -2, top: -2, width: 24, height: 24, borderRadius: '50%', background: COLOR.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
                    <svg width="12" height="12" viewBox="0 0 22 22" aria-hidden="true"><path d="M7 10V7a4 4 0 0 1 8 0v3M5 10h12v9H5z" stroke={COLOR.white} stroke-width="2.4" fill="none" stroke-linejoin="round" /></svg>
                  </span>
                )}
              </span>
              <span style={css(tagStyle)}>{tag}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

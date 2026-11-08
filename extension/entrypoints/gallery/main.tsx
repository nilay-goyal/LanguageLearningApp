// Development only (left out of every other build). Shows the shared UI pieces at their real sizes,
// to compare against the screens in design/handoff/screenshots.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import {
  ACCESSORY_SLOT,
  AccessoryIcon,
  type AccessoryId,
  CARD,
  ChevronsIcon,
  COLOR,
  css,
  Dots,
  Flower,
  FONT,
  Gem,
  Heart,
  Mascot,
  PAGE_FONT_CSS,
  PillButton,
  PlayIcon,
  Sparkle,
  type Stage,
  type TabId,
  WavyNav,
} from '../../src/ui';
import { Screens } from './screens';

const styles = `${PAGE_FONT_CSS}
body { margin: 0; padding: 24px; background: #d8d4cb; font-family: ${FONT.body}; color: ${COLOR.ink}; }
.row { display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start; }
.card { width: ${CARD.width}px; height: ${CARD.height}px; box-sizing: border-box; border-radius: 24px; position: relative; overflow: hidden; }
h2 { font-family: ${FONT.display}; font-size: 15px; margin: 0 0 6px; }
`;

const ACCESSORIES: AccessoryId[] = ['beret', 'sunglasses', 'partyHat', 'scarf', 'crown', 'headphones'];
const STAGES: Stage[] = ['seed', 'sprout', 'bud', 'bloom', 'full'];

function Wardrobe() {
  const [tab, setTab] = useState<TabId>('wardrobe');
  return (
    <div>
      <h2>Wardrobe pieces (compare with V3Closet.png)</h2>
      <div class="card" style={css({ background: COLOR.lilac })} data-testid="card-wardrobe">
        <div style={css({ display: 'flex', justifyContent: 'center', paddingTop: 20 })}>
          <Mascot stage="bud" wearing={{ hat: 'beret' }} label="Your flower wearing: beret" />
        </div>
        <div style={css({ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', rowGap: 10, padding: '14px 16px 0' })}>
          {ACCESSORIES.map((id) => (
            <div key={id} style={css({ display: 'flex', justifyContent: 'center' })}>
              <span
                style={css({ width: 76, height: 76, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLOR.white, border: '2px solid rgba(18,18,18,0.25)' })}
                title={ACCESSORY_SLOT[id]}
              >
                <AccessoryIcon id={id} />
              </span>
            </div>
          ))}
        </div>
        <WavyNav active={tab} onSelect={setTab} questsLeft={2} />
      </div>
    </div>
  );
}

function Stages() {
  return (
    <div>
      <h2>Stages (Seed, Sprout, Bud, Bloom, Full bloom)</h2>
      <div class="card" style={css({ background: COLOR.sun })} data-testid="card-stages">
        <div style={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 12 })}>
          {STAGES.map((stage) => (
            <div key={stage} style={css({ textAlign: 'center' })}>
              <Mascot stage={stage} size={150} label={stage} />
              <div style={css({ fontFamily: FONT.display, fontWeight: 600 })}>{stage}</div>
            </div>
          ))}
          <div style={css({ textAlign: 'center' })}>
            <Mascot stage="bloom" wearing={{ hat: 'crown', eyes: 'sunglasses', neck: 'scarf' }} size={150} label="crown, sunglasses, scarf" />
            <div style={css({ fontFamily: FONT.display, fontWeight: 600 })}>worn together</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Shapes() {
  return (
    <div>
      <h2>Shapes and controls</h2>
      <div class="card" style={css({ background: COLOR.cream })} data-testid="card-shapes">
        <div style={css({ display: 'flex', gap: 14, alignItems: 'center', padding: 20, flexWrap: 'wrap' })}>
          <Sparkle size={48} />
          <Sparkle size={48} variant="solid" />
          <Heart size={48} />
          <Flower petals={4} size={64} />
          <Flower petals={6} size={64} />
          <Flower petals={8} size={64} />
          <span style={css({ background: COLOR.ink, borderRadius: 999, padding: '8px 14px', display: 'flex', gap: 6, alignItems: 'center', color: COLOR.white, fontWeight: 600 })}>
            <Gem /> 320
          </span>
        </div>
        <div style={css({ padding: '0 20px', display: 'grid', gap: 16 })}>
          <div style={css({ background: COLOR.sun, borderRadius: 24, padding: 16, display: 'grid', gap: 16 })}>
            <PillButton label="Let's go" />
            <Dots count={5} index={0} />
          </div>
          <PillButton
            height={60}
            label={
              <span style={css({ display: 'flex', flexDirection: 'column', textAlign: 'left' })}>
                <span style={css({ fontSize: 15, fontWeight: 600 })}>Resume Lupin · S1 E3</span>
                <span style={css({ fontSize: 12, opacity: 0.7 })}>6 min saves today's streak</span>
              </span>
            }
            icon={
              <span style={css({ width: 44, height: 44, borderRadius: '50%', background: COLOR.tangerine, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
                <PlayIcon />
              </span>
            }
          />
          <ChevronsIcon color={COLOR.ink} />
        </div>
      </div>
    </div>
  );
}

// ?screens shows every screen from the latest handoff with demo data; otherwise the shared pieces.
const showScreens = new URLSearchParams(location.search).has('screens');

render(
  <>
    <style>{styles}</style>
    {showScreens ? (
      <Screens />
    ) : (
      <div class="row">
        <Wardrobe />
        <Stages />
        <Shapes />
      </div>
    )}
  </>,
  document.getElementById('app')!,
);

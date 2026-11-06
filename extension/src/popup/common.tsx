// Pieces shared by the popup tabs.
import type { ComponentChildren } from 'preact';
import { COLOR, css, FONT, Gem } from '../ui';

/** One 360 x 600 tab, with its own background colour. */
export function Card({ background, color = COLOR.ink, children, testId }: { background: string; color?: string; children: ComponentChildren; testId: string }) {
  return (
    <section
      data-testid={testId}
      style={css({ width: 360, height: 600, boxSizing: 'border-box', background, borderRadius: 24, position: 'relative', overflow: 'hidden', fontFamily: FONT.body, color })}
    >
      {children}
    </section>
  );
}

/** The black gem count in the corner. It opens the Wardrobe when `onClick` is given. */
export function GemChip({ gems, onClick }: { gems: number; onClick?: () => void }) {
  const style = css({
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    height: 36,
    padding: '0 12px 0 9px',
    borderRadius: 999,
    border: 'none',
    background: COLOR.ink,
    color: COLOR.white,
    fontFamily: FONT.body,
    fontSize: 13,
    fontWeight: 600,
  });
  return onClick ? (
    <button type="button" aria-label={`${gems} gems, open wardrobe`} data-testid="gems" onClick={onClick} style={{ ...style, cursor: 'pointer' }}>
      <Gem />
      {gems}
    </button>
  ) : (
    <span aria-live="polite" data-testid="gems" style={style}>
      <Gem />
      {gems}
    </span>
  );
}

export const CHIP_FONT = css({ fontFamily: FONT.display });

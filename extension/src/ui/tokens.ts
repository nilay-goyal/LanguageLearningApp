// Design tokens from the approved UI handoff (design/handoff/HANDOFF.md). Don't change a value
// without asking: colours, radii and type are part of the approved design.

export const COLOR = {
  ink: '#121212',
  cream: '#F6F3EC',
  sun: '#FFE04A',
  lilac: '#DCCBFF',
  tangerine: '#FF6A3D',
  cobalt: '#2D4BFF',
  pink: '#FFB4D2',
  coral: '#FF5C5C',
  purple: '#B66BEB',
  leaf: '#7BC67E',
  periwinkle: '#7D8FFF',
  white: '#FFFFFF',
  /** The "on" dot on Home. */
  green: '#3DBE6B',
  /** The "paused" dot on Home. */
  grey: '#8A8A8A',
} as const;

export const FONT = {
  display: "'Bricolage Grotesque', sans-serif",
  body: "Inter, system-ui, sans-serif",
} as const;

/** Big rounded corners: 40 onboarding cards, 24 popup, 999 for every button and chip. */
export const RADIUS = { card: 40, popup: 24, pill: 999 } as const;

/** The popup and onboarding cards are 360 x 600. */
export const CARD = { width: 360, height: 600 } as const;

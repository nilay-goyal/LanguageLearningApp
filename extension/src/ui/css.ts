// This version of Preact doesn't add "px" to numeric style values, so a plain `height: 54` is dropped.
// `css()` turns numbers into pixels, except for properties that take a plain number.

const UNITLESS = new Set(['opacity', 'fontWeight', 'zIndex', 'lineHeight', 'flex', 'flexGrow', 'flexShrink', 'order', 'scale']);

type Value = string | number | undefined | null | false;
type Style = Record<string, Value>;

/** Pixel-ify a style object. Strings pass through unchanged and empty values are left out. */
export function css(style: Style): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(style)) {
    if (value === undefined || value === null || value === false) continue;
    out[key] = typeof value === 'number' && !UNITLESS.has(key) && value !== 0 ? `${value}px` : String(value);
  }
  return out;
}

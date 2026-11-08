import { MOTION_CSS } from './motion';

// Bricolage Grotesque (headings, numbers) and Inter (body), both bundled in the extension
// (public/fonts, SIL Open Font License) so nothing loads from a remote font service.

const FILES = [
  { family: 'Bricolage Grotesque', file: 'bricolage-grotesque-opsz.woff2', weight: '200 800' },
  { family: 'Inter', file: 'inter-400.woff2', weight: '400' },
  { family: 'Inter', file: 'inter-500.woff2', weight: '500' },
  { family: 'Inter', file: 'inter-600.woff2', weight: '600' },
] as const;

/** @font-face rules for extension pages (popup, onboarding), which can load their own files, plus the motion rules every page uses. */
export const PAGE_FONT_CSS =
  FILES.map(
    (f) => `@font-face { font-family: '${f.family}'; font-style: normal; font-weight: ${f.weight}; font-display: swap; src: url('/fonts/${f.file}') format('woff2'); }`,
  ).join('\n') + MOTION_CSS;

let loading: Promise<void> | null = null;

/**
 * For the Netflix page. @font-face inside a shadow root is unreliable, so the fonts are
 * registered on the page's own font set from the extension's files. Resolves even if a
 * font fails, and the card falls back to the system fonts.
 */
export function loadPageFonts(urlFor: (file: string) => string): Promise<void> {
  loading ??= Promise.all(
    FILES.map(async (f) => {
      try {
        const face = new FontFace(f.family, `url(${urlFor(f.file)}) format('woff2')`, { weight: f.weight, style: 'normal' });
        document.fonts.add(await face.load());
      } catch {
        // Falls back to the system font.
      }
    }),
  ).then(() => undefined);
  return loading;
}

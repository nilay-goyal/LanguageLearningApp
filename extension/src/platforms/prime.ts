// Prime Video (primevideo.com): a title lives at /detail/<id> and the player opens over that page, so the address
// doesn't say whether something is playing. The player is `.dv-player-fullscreen`, the subtitle file is a TTML
// file the player downloads, and the only stable class on a caption is `atvwebplayersdk-captions-text`
// (the rest of Amazon's class names are scrambled and change). Checked 2026-11-07, see docs/platforms.md.
import type { PlatformAdapter } from './types';

const DETAIL = /^\/detail\/([A-Z0-9]{10,})/;

/** The title id in /detail/0NNBEHQIY647BEZW63WFQXJA7V, or null on any other page. */
export const primeTitleId = (pathname: string): string | null => pathname.match(DETAIL)?.[1] ?? null;

/** Where "Resume" goes: the title's page, where the player's own Resume button is. */
export const primeResumeUrl = (id: string): string => `https://www.primevideo.com/detail/${id}`;

const PLAYER = '.dv-player-fullscreen';
const CAPTION = '.atvwebplayersdk-captions-text';

const playerVideo = (): HTMLVideoElement | null => {
  const videos = [...document.querySelectorAll<HTMLVideoElement>(`${PLAYER} video`)];
  // The page also holds a hidden trailer player; the real one is the one with a length.
  return videos.find((v) => v.duration > 0) ?? videos[0] ?? null;
};

export const primeAdapter: PlatformAdapter = {
  id: 'prime',
  needsSubtitlePrompt: true,
  matches: ['https://www.primevideo.com/*'],
  pageKey: () => primeTitleId(location.pathname) ?? location.pathname,
  // Playing, not browsing: the full-screen player exists only while something plays.
  isWatchPage: () => playerVideo() !== null,
  episodeId: () => {
    const id = primeTitleId(location.pathname);
    return id && playerVideo() ? `pv:${id}` : null;
  },
  resumePath: () => {
    const id = primeTitleId(location.pathname);
    return id ? primeResumeUrl(id) : null;
  },
  video: playerVideo,
  native: {
    root: CAPTION,
    text: CAPTION,
    style: '',
    // Captions are created and removed as they change, so watch the player that holds them instead.
    watch: () => document.querySelector<HTMLElement>(PLAYER),
    read: (watched) =>
      [...watched.querySelectorAll<HTMLElement>(CAPTION)]
        .map((e) => e.innerText.trim())
        .filter(Boolean)
        .join('\n'),
  },
  // Not verified: no ad has been seen yet, so there is no known marker to look for.
  adPlaying: () => false,
};

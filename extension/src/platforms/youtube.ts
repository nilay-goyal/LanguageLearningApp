// YouTube: a video lives at /watch?v=<11 characters>, the player draws captions into .ytp-caption-window-container,
// and the video's captions arrive as one JSON file (json3) the player requests itself. Everything
// YouTube-specific the shared player needs is here.
import type { PlatformAdapter } from './types';

const VIDEO_ID = /^[\w-]{11}$/;

/** The video id in a /watch URL's search part ("?v=dQw4w9WgXcQ"), or null. Shorts, the home page and others have none. */
export function youtubeVideoId(pathname: string, search: string): string | null {
  if (pathname !== '/watch') return null;
  const id = new URLSearchParams(search).get('v');
  return id && VIDEO_ID.test(id) ? id : null;
}

/** The full address "Resume" opens: the video itself, with nothing else from the address kept. */
export const youtubeResumeUrl = (id: string): string => `https://www.youtube.com/watch?v=${id}`;

/**
 * What a caption request asked for. YouTube's player asks for /api/timedtext with lang= (and tlang= for a
 * machine translation). Auto-generated captions (kind=asr) are left out: they are rough and have no sentences.
 * Returns null for anything that isn't a caption request we want.
 */
export function describeYoutubeRequest(url: string): { language: string | null } | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!u.pathname.endsWith('/api/timedtext')) return null;
  if (u.searchParams.get('kind') === 'asr') return null;
  return { language: u.searchParams.get('tlang') ?? u.searchParams.get('lang') };
}

const id = () => youtubeVideoId(location.pathname, location.search);

export const youtubeAdapter: PlatformAdapter = {
  id: 'youtube',
  matches: ['https://www.youtube.com/*'],
  // YouTube moves between videos without reloading, so the video id is what changes.
  pageKey: () => id() ?? location.pathname,
  isWatchPage: () => id() !== null,
  episodeId: () => {
    const v = id();
    return v ? `yt:${v}` : null;
  },
  resumePath: () => {
    const v = id();
    return v ? youtubeResumeUrl(v) : null;
  },
  video: () => document.querySelector('video.html5-main-video') ?? document.querySelector('#movie_player video'),
  native: { root: '.ytp-caption-window-container', text: '.caption-window', style: '.ytp-caption-segment' },
  adPlaying: () => !!document.getElementById('movie_player')?.classList.contains('ad-showing'),
};

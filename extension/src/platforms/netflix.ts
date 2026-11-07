// Netflix: the watch page lives at /watch/<number>, the player draws captions into .player-timedtext, and the
// episode's subtitle file arrives as TTML. Everything Netflix-specific the shared player needs is here.
import type { PlatformAdapter } from './types';

const WATCH = /^\/watch(\/|$)/;
const WATCH_ID = /^\/watch\/(\d{1,12})/;

export const isNetflixWatchPath = (pathname: string): boolean => WATCH.test(pathname);
/** The number in /watch/80192098, or null. */
export const netflixEpisodeId = (pathname: string): string | null => pathname.match(WATCH_ID)?.[1] ?? null;
/** "/watch/80192098" with anything after the number (a query, a track) dropped, or null. */
export const netflixResumePath = (pathname: string): string | null => {
  const id = netflixEpisodeId(pathname);
  return id ? `/watch/${id}` : null;
};

export const netflixAdapter: PlatformAdapter = {
  id: 'netflix',
  matches: ['https://www.netflix.com/*'],
  pageKey: () => location.pathname,
  isWatchPage: () => isNetflixWatchPath(location.pathname),
  episodeId: () => netflixEpisodeId(location.pathname),
  resumePath: () => netflixResumePath(location.pathname),
  video: () => document.querySelector('video'),
  native: { root: '.player-timedtext', text: '.player-timedtext-text-container', style: 'span span' },
  adPlaying: () => false,
};

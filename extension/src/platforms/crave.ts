// Crave (crave.ca): an episode plays at /en/play/<show>/<name>-s1e2-<number>, the player is Shaka (DASH), and the
// subtitles arrive as small WebVTT-in-MP4 pieces fetched while the episode plays. Captions are on by default and
// drawn into Shaka's own `.shaka-text-container`. Checked 2026-11-07, see docs/platforms.md.
import type { PlatformAdapter } from './types';

const PLAY = /^\/(en|fr)\/play\//;
const EPISODE = /-(\d{4,})$/;

/** The number at the end of an episode's address, or null. */
export function craveEpisodeNumber(pathname: string): string | null {
  return PLAY.test(pathname) ? (pathname.match(EPISODE)?.[1] ?? null) : null;
}

/** Where "Resume" goes: the episode's own page. */
export const craveResumeUrl = (pathname: string): string => `https://www.crave.ca${pathname}`;

const LANGUAGE_WORDS: Record<string, string> = { english: 'en', french: 'fr' };

/**
 * What a subtitle piece's address says. Pieces of the subtitle track have "textbox-<hash>-<language>-<role>-<n>" in
 * their path (the language is spelled out); video and audio pieces don't. Returns null for anything that isn't a
 * subtitle piece, or whose language we don't know, so an unknown language is never taken for English.
 */
export function describeCraveRequest(url: string): { language: string | null } | null {
  let path: string;
  try {
    path = new URL(url).pathname;
  } catch {
    return null;
  }
  if (!path.endsWith('.m4s')) return null;
  const word = path.match(/\/textbox-[^/-]+-([a-z]+)-/)?.[1];
  const language = word ? LANGUAGE_WORDS[word] : undefined;
  return language ? { language } : null;
}

const video = (): HTMLVideoElement | null => document.querySelector('[id^="video-element-container"] video') ?? document.querySelector('video');

export const craveAdapter: PlatformAdapter = {
  id: 'crave',
  needsSubtitlePrompt: true,
  matches: ['https://www.crave.ca/*'],
  pageKey: () => location.pathname,
  isWatchPage: () => PLAY.test(location.pathname),
  episodeId: () => {
    const n = craveEpisodeNumber(location.pathname);
    return n ? `cv:${n}` : null;
  },
  resumePath: () => (craveEpisodeNumber(location.pathname) ? craveResumeUrl(location.pathname) : null),
  video,
  native: { root: '.shaka-text-container', text: 'div', style: 'span' },
  // Not verified: no ad has been seen yet, so there is no known marker to look for.
  adPlaying: () => false,
};

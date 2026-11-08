// Choosing which of a YouTube video's caption tracks to learn from: a person-made English one. Auto-generated
// ones (kind "asr") are rough and have no sentence breaks, so they are never chosen.

export interface YoutubeTrack {
  languageCode: string;
  /** "asr" for auto-generated, otherwise empty or missing. */
  kind?: string;
}

const isEnglish = (t: { languageCode?: string }) => (t.languageCode ?? '').toLowerCase().startsWith('en');
const isHuman = (t: { kind?: string }) => t.kind !== 'asr';

/**
 * 'keep' when a person-made English track is already on, the track to turn on, or null when the video has no
 * person-made English captions. Plain "en" beats variants like "en-GB".
 */
export function chooseEnglishCaption(current: { languageCode?: string; kind?: string }, tracks: YoutubeTrack[]): 'keep' | YoutubeTrack | null {
  if (current.languageCode && isEnglish(current) && isHuman(current)) return 'keep';
  const english = tracks.filter((t) => isEnglish(t) && isHuman(t));
  return english.find((t) => t.languageCode.toLowerCase() === 'en') ?? english[0] ?? null;
}

// One door for every subtitle format. Each service sends its files in its own format; they all come out as the
// same timed cues.
import { parseJson3 } from './json3';
import { base64ToBytes, parseMp4Vtt } from './mp4vtt';
import { type Cue, parseTtml, ttmlLanguage } from './ttml';

// "mp4vtt" pieces carry their bytes as base64 text.
export type SubtitleFormat = 'ttml' | 'json3' | 'mp4vtt';

export interface ParsedSubtitle {
  cues: Cue[];
  /** The language the file says it is in, like "en" or "fr-CA", if it says. */
  language: string | null;
  /** Times are on the video's own clock, so the file needs no matching against the player's captions. */
  absolute: boolean;
  /** One small piece of a stream that arrives in many (the cues of a few seconds), not a whole file. */
  piece: boolean;
}

export function parseSubtitle(format: SubtitleFormat, body: string): ParsedSubtitle {
  switch (format) {
    case 'ttml':
      return { cues: parseTtml(body), language: ttmlLanguage(body), absolute: false, piece: false };
    case 'json3':
      // The file doesn't say which language it is: the page hook reads that from the request.
      return { cues: parseJson3(body), language: null, absolute: true, piece: false };
    case 'mp4vtt':
      // Nor does this: the page hook reads the language from the piece's address.
      return { cues: parseMp4Vtt(base64ToBytes(body)), language: null, absolute: true, piece: true };
  }
}

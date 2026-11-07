// One door for every subtitle format. Each service sends its files in its own format; they all come out as the
// same timed cues.
import { type Cue, parseTtml, ttmlLanguage } from './ttml';

export type SubtitleFormat = 'ttml';

export interface ParsedSubtitle {
  cues: Cue[];
  /** The language the file says it is in, like "en" or "fr-CA", if it says. */
  language: string | null;
}

export function parseSubtitle(format: SubtitleFormat, body: string): ParsedSubtitle {
  switch (format) {
    case 'ttml':
      return { cues: parseTtml(body), language: ttmlLanguage(body) };
  }
}

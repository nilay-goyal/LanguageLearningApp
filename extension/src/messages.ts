// Messages between the page-context hook and the extension's content script.
import type { SubtitleFormat } from './subtitles/parse';

/** Page to content script: a subtitle file was downloaded, in the format the service uses. */
export const SUBTITLE_MESSAGE = 'subtitle-learning:subtitle';

export interface SubtitleMessage {
  type: typeof SUBTITLE_MESSAGE;
  format: SubtitleFormat;
  /** The language the request asked for, when the file doesn't say (YouTube). */
  language?: string | null;
  /** The whole file as text. */
  body: string;
  /** Where the video was when it arrived, to help place short files. */
  currentTime: number | null;
}

/** Content script to page: make sure the English track is on, or restore the original. */
export const COMMAND_MESSAGE = 'subtitle-learning:command';

export interface CommandMessage {
  type: typeof COMMAND_MESSAGE;
  /** refresh-track switches the English track off and on, which makes Netflix download its file again. */
  command: 'ensure-english' | 'restore-track' | 'refresh-track';
}

/** Page to content script: the outcome of ensure-english. */
export const TRACK_STATUS_MESSAGE = 'subtitle-learning:track-status';

export interface TrackStatusMessage {
  type: typeof TRACK_STATUS_MESSAGE;
  /** kept: English was already on. switched: we turned it on. no-english: the title has none. unavailable: the player API couldn't be used. */
  status: 'kept' | 'switched' | 'no-english' | 'unavailable';
}

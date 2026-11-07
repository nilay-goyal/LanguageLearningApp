// What the shared player needs to know about a streaming service. One adapter per service, so a change on one
// site breaks only that file. Everything else (cue store, learning session, captions, hover card, end card,
// progress) is the same on every service.

export type ServiceId = 'netflix';

export interface PlatformAdapter {
  id: ServiceId;
  /** Match patterns for the manifest. The page's host also picks the adapter. */
  matches: string[];
  /** Identifies the page. It changes when the viewer moves to another video. */
  pageKey(): string;
  /** Whether a video is meant to be showing here (as opposed to a browse or search page). */
  isWatchPage(): boolean;
  /** The id sent to the translator for this video, or null when there isn't one. */
  episodeId(): string | null;
  /** Where "Resume" should go: a path on the same site. Kept only on this device. */
  resumePath(): string | null;
  /** The video element that is the clock for the captions. */
  video(): HTMLVideoElement | null;
  /** The service's own caption elements: to hide them, to read them and to copy their look. */
  native: {
    /** The element Netflix-style players draw captions into. */
    root: string;
    /** One block of caption text inside it, whose position we copy. */
    text: string;
    /** The element inside that block whose font and colour we copy. */
    style: string;
  };
  /** An ad is playing. Our captions hide, nothing is counted, and the session holds still. */
  adPlaying(): boolean;
}

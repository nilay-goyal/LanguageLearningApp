// Runs in YouTube's page context at document_start. Forwards caption files to the content script (through the
// shared network hook) and turns on the English captions through the player's own controls.
// Every part is wrapped so that a failure here can never reach YouTube's player.
import { COMMAND_MESSAGE, type CommandMessage, TRACK_STATUS_MESSAGE, type TrackStatusMessage } from '../src/messages';
import { installNetworkHook } from '../src/platforms/hookKit';
import { describeYoutubeRequest, youtubeAdapter } from '../src/platforms/youtube';
import { chooseEnglishCaption, type YoutubeTrack } from '../src/platforms/youtubeTracks';

interface YoutubePlayer extends HTMLElement {
  setOption(module: string, option: string, value: unknown): void;
  getOption(module: string, option: string): unknown;
  loadModule(module: string): void;
  unloadModule(module: string): void;
  getPlayerResponse?(): { captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: { languageCode: string; kind?: string }[] } }; videoDetails?: { videoId?: string } };
}

const RETRY_MS = 500;
const ATTEMPTS = 40;
const REFRESH_GAP_MS = 400;

function player(): YoutubePlayer | null {
  const el = document.getElementById('movie_player') as YoutubePlayer | null;
  return el && typeof el.setOption === 'function' ? el : null;
}

/** The captions this video has, or null while the player hasn't loaded them for the video on screen. */
function tracks(p: YoutubePlayer): YoutubeTrack[] | null {
  const response = p.getPlayerResponse?.();
  const wanted = new URLSearchParams(location.search).get('v');
  if (!response || (wanted && response.videoDetails?.videoId !== wanted)) return null;
  return (response.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []).map((t) => ({ languageCode: t.languageCode, kind: t.kind }));
}

function hookTrackControl() {
  // The caption setting before we changed it, to put back when turned off. Null: captions were off.
  let original: { languageCode?: string } | null = null;
  let switched = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const report = (status: TrackStatusMessage['status']) => {
    const message: TrackStatusMessage = { type: TRACK_STATUS_MESSAGE, status };
    window.postMessage(message, window.location.origin);
  };

  const current = (p: YoutubePlayer): { languageCode?: string; kind?: string } => {
    try {
      return (p.getOption('captions', 'track') as { languageCode?: string; kind?: string } | null) ?? {};
    } catch {
      return {};
    }
  };

  const ensureEnglish = (attempt = 0) => {
    clearTimeout(retry);
    const again = () => {
      if (attempt < ATTEMPTS) retry = setTimeout(() => ensureEnglish(attempt + 1), RETRY_MS);
      else report('unavailable');
    };
    try {
      const p = player();
      const list = p ? tracks(p) : null;
      if (!p || !list) return again();
      const now = current(p);
      const choice = chooseEnglishCaption(now, list);
      if (choice === 'keep') return report('kept');
      if (!choice) return report('no-english');
      if (!switched) original = now.languageCode ? { languageCode: now.languageCode } : null;
      p.loadModule('captions');
      p.setOption('captions', 'track', { languageCode: choice.languageCode });
      switched = true;
      report('switched');
    } catch {
      again();
    }
  };

  const restore = () => {
    clearTimeout(retry);
    if (!switched) return;
    switched = false;
    try {
      const p = player();
      if (!p) return;
      if (original?.languageCode) p.setOption('captions', 'track', original);
      else p.unloadModule('captions');
    } catch {}
  };

  // Makes the player ask for the captions again, by turning them off and on.
  const refresh = () => {
    try {
      const p = player();
      if (!p) return;
      const now = current(p);
      if (!now.languageCode) return;
      p.unloadModule('captions');
      setTimeout(() => {
        try {
          p.loadModule('captions');
          p.setOption('captions', 'track', { languageCode: now.languageCode });
        } catch {}
      }, REFRESH_GAP_MS);
    } catch {}
  };

  window.addEventListener('message', (event: MessageEvent<CommandMessage>) => {
    if (event.source !== window || event.data?.type !== COMMAND_MESSAGE) return;
    if (event.data.command === 'ensure-english') ensureEnglish();
    else if (event.data.command === 'refresh-track') refresh();
    else restore();
  });
}

export default defineContentScript({
  matches: youtubeAdapter.matches,
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    installNetworkHook(['json3'], undefined, describeYoutubeRequest);
    hookTrackControl();
  },
});

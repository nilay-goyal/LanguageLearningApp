// Runs in Prime Video's page context at document_start. Forwards the TTML subtitle file the player downloads to
// the content script (through the shared network hook). Prime has no player API for choosing a subtitle track, so
// the viewer turns English subtitles on themselves and this only listens.
// Every part is wrapped so that a failure here can never reach Prime's player.
import { COMMAND_MESSAGE, type CommandMessage, TRACK_STATUS_MESSAGE, type TrackStatusMessage } from '../src/messages';
import { installNetworkHook } from '../src/platforms/hookKit';
import { primeAdapter } from '../src/platforms/prime';

export default defineContentScript({
  matches: primeAdapter.matches,
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    installNetworkHook(['ttml']);
    // There is nothing to switch here, so say so rather than leave the page waiting for an answer.
    window.addEventListener('message', (event: MessageEvent<CommandMessage>) => {
      if (event.source !== window || event.data?.type !== COMMAND_MESSAGE || event.data.command !== 'ensure-english') return;
      const message: TrackStatusMessage = { type: TRACK_STATUS_MESSAGE, status: 'unavailable' };
      window.postMessage(message, window.location.origin);
    });
  },
});

// Runs in Crave's page context at document_start. Forwards the subtitle pieces the player fetches to the content
// script (through the shared network hook). Captions are on by default and Shaka's player object is not reachable,
// so there is no track to choose here; this only listens.
// Every part is wrapped so that a failure here can never reach Crave's player.
import { COMMAND_MESSAGE, type CommandMessage, TRACK_STATUS_MESSAGE, type TrackStatusMessage } from '../src/messages';
import { craveAdapter, describeCraveRequest } from '../src/platforms/crave';
import { installNetworkHook } from '../src/platforms/hookKit';

export default defineContentScript({
  matches: craveAdapter.matches,
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    installNetworkHook(['mp4vtt'], undefined, describeCraveRequest);
    window.addEventListener('message', (event: MessageEvent<CommandMessage>) => {
      if (event.source !== window || event.data?.type !== COMMAND_MESSAGE || event.data.command !== 'ensure-english') return;
      const message: TrackStatusMessage = { type: TRACK_STATUS_MESSAGE, status: 'unavailable' };
      window.postMessage(message, window.location.origin);
    });
  },
});

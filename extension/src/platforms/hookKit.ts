// Runs in the page's own context. Watches the network for subtitle files and forwards them to the content
// script. Every service's hook uses this, so each needs only its own player controls. Everything here is wrapped
// so that a failure can never reach the service's player.
import { SUBTITLE_MESSAGE, type SubtitleMessage } from '../messages';
import type { SubtitleFormat } from '../subtitles/parse';
import { isTtml } from '../subtitles/ttml';

/** Binary responses larger than this can't be subtitles (they are video segments). */
const MAX_SUBTITLE_BYTES = 8_000_000;

/** Which subtitle format a downloaded text is, from how it starts. Null if it isn't one. */
export function sniffFormat(text: string, wanted: SubtitleFormat[]): SubtitleFormat | null {
  if (wanted.includes('ttml') && isTtml(text)) return 'ttml';
  return null;
}

/** Whether the first bytes of a binary response look like text worth decoding in full. */
export function looksLikeText(start: string): boolean {
  return start.trimStart().startsWith('<');
}

/** Hooks XHR and fetch. `forward` is called with each subtitle file found. */
export function installNetworkHook(wanted: SubtitleFormat[], send: (message: SubtitleMessage) => void = (m) => window.postMessage(m, window.location.origin)): void {
  const forward = (text: string) => {
    const format = sniffFormat(text, wanted);
    if (!format) return;
    send({ type: SUBTITLE_MESSAGE, format, body: text, currentTime: document.querySelector('video')?.currentTime ?? null });
  };

  const forwardBinary = (buffer: ArrayBuffer) => {
    if (buffer.byteLength > MAX_SUBTITLE_BYTES) return;
    // Look at the start first, so video data is never decoded.
    if (looksLikeText(new TextDecoder().decode(buffer.slice(0, 64)))) forward(new TextDecoder().decode(buffer));
  };

  const xhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, ...args: Parameters<typeof xhrSend>) {
    this.addEventListener('load', () => {
      try {
        if (this.responseType === '' || this.responseType === 'text') forward(this.responseText);
        else if (this.responseType === 'arraybuffer' && this.response instanceof ArrayBuffer) forwardBinary(this.response);
      } catch {}
    });
    return xhrSend.apply(this, args);
  };

  const fetchOriginal = window.fetch;
  window.fetch = async (...args) => {
    const response = await fetchOriginal(...args);
    try {
      if ((response.headers.get('content-type') ?? '').includes('xml')) {
        response.clone().text().then(forward, () => {});
      }
    } catch {}
    return response;
  };
}

// Runs in the page's own context. Watches the network for subtitle files and forwards them to the content
// script. Every service's hook uses this, so each needs only its own player controls. Everything here is wrapped
// so that a failure can never reach the service's player.
import { SUBTITLE_MESSAGE, type SubtitleMessage } from '../messages';
import type { SubtitleFormat } from '../subtitles/parse';
import { isJson3 } from '../subtitles/json3';
import { bytesToBase64, isMp4Vtt } from '../subtitles/mp4vtt';
import { isTtml } from '../subtitles/ttml';

/** Binary responses larger than this can't be subtitles (they are video segments). */
const MAX_SUBTITLE_BYTES = 8_000_000;

/** Which subtitle format a downloaded text is, from how it starts. Null if it isn't one. */
export function sniffFormat(text: string, wanted: SubtitleFormat[]): SubtitleFormat | null {
  if (wanted.includes('ttml') && isTtml(text)) return 'ttml';
  if (wanted.includes('json3') && isJson3(text)) return 'json3';
  return null;
}

/** Addresses that are subtitle files whatever the server calls them (Prime sends its TTML as plain binary). */
export const looksLikeSubtitleUrl = (url: string): boolean => /\.(ttml2?|dfxp|vtt)(\?|$)/i.test(url) || url.includes('timedtext');

/** Whether the first bytes of a binary response look like text worth decoding in full. */
export function looksLikeText(start: string): boolean {
  const first = start.trimStart()[0];
  return first === '<' || first === '{';
}

/** What a service's hook can say about a request, from its address: which language was asked for, or null to ignore it. */
export type DescribeRequest = (url: string) => { language: string | null } | null;

/** Hooks XHR and fetch. `send` is called with each subtitle file found; `describe` can ignore requests or name their language. */
export function installNetworkHook(
  wanted: SubtitleFormat[],
  send: (message: SubtitleMessage) => void = (m) => window.postMessage(m, window.location.origin),
  describe?: DescribeRequest,
): void {
  const forward = (text: string, url = '') => {
    const format = sniffFormat(text, wanted);
    if (!format) return;
    const about = describe ? describe(url) : { language: null };
    if (!about) return;
    send({ type: SUBTITLE_MESSAGE, format, body: text, language: about.language, currentTime: document.querySelector('video')?.currentTime ?? null });
  };

  const forwardBinary = (buffer: ArrayBuffer, url: string) => {
    if (buffer.byteLength > MAX_SUBTITLE_BYTES) return;
    if (wanted.includes('mp4vtt')) {
      const bytes = new Uint8Array(buffer);
      if (isMp4Vtt(bytes)) {
        const about = describe ? describe(url) : { language: null };
        if (about) send({ type: SUBTITLE_MESSAGE, format: 'mp4vtt', body: bytesToBase64(bytes), language: about.language, currentTime: document.querySelector('video')?.currentTime ?? null });
        return;
      }
    }
    // Look at the start first, so video data is never decoded.
    if (looksLikeText(new TextDecoder().decode(buffer.slice(0, 64)))) forward(new TextDecoder().decode(buffer), url);
  };

  const xhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, ...args: Parameters<typeof xhrSend>) {
    this.addEventListener('load', () => {
      try {
        if (this.responseType === '' || this.responseType === 'text') forward(this.responseText, this.responseURL);
        else if (this.responseType === 'arraybuffer' && this.response instanceof ArrayBuffer) forwardBinary(this.response, this.responseURL);
      } catch {}
    });
    return xhrSend.apply(this, args);
  };

  const fetchOriginal = window.fetch;
  window.fetch = async (...args) => {
    const response = await fetchOriginal(...args);
    try {
      const type = response.headers.get('content-type') ?? '';
      // Small binary pieces: only the addresses the service's hook says are subtitles are read, never video.
      if (wanted.includes('mp4vtt') && describe?.(response.url)) {
        response.clone().arrayBuffer().then((buffer) => forwardBinary(buffer, response.url), () => {});
        return response;
      }
      if (type.includes('xml') || type.includes('json') || looksLikeSubtitleUrl(response.url)) {
        response.clone().text().then((text) => forward(text, response.url), () => {});
      }
    } catch {}
    return response;
  };
}

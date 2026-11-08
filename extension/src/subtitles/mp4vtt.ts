// WebVTT inside MP4 segments, as used by DASH services such as Crave. The subtitles arrive in small pieces
// (about six seconds each), every piece a few hundred bytes: a "moof" box with the start time and the length of
// each sample, then an "mdat" box holding the samples. A sample is either an empty cue ("vtte", nothing on screen)
// or a cue ("vttc") whose "payl" box holds the text. Times are on the video's own clock.
import type { Cue, Run } from './ttml';

interface Box {
  type: string;
  /** Where the box's contents start and end in the bytes. */
  start: number;
  end: number;
}

const DEFAULT_TIMESCALE = 90_000;

function boxesIn(view: DataView, from: number, to: number): Box[] {
  const out: Box[] = [];
  let at = from;
  while (at + 8 <= to) {
    let size = view.getUint32(at);
    let header = 8;
    const type = String.fromCharCode(view.getUint8(at + 4), view.getUint8(at + 5), view.getUint8(at + 6), view.getUint8(at + 7));
    if (size === 1 && at + 16 <= to) {
      // A 64-bit size. Subtitle pieces are tiny, so a size that doesn't fit in 32 bits is not one of them.
      if (view.getUint32(at + 8) !== 0) break;
      size = view.getUint32(at + 12);
      header = 16;
    } else if (size === 0) {
      size = to - at;
    }
    if (size < header || at + size > to) break;
    out.push({ type, start: at + header, end: at + size });
    at += size;
  }
  return out;
}

const child = (view: DataView, parent: Box, type: string): Box | undefined => boxesIn(view, parent.start, parent.end).find((b) => b.type === type);

/** Whether the bytes look like a WebVTT-in-MP4 piece, judged from the first boxes and a cue box in the data. */
export function isMp4Vtt(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 16 || bytes.byteLength > 2_000_000) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const top = boxesIn(view, 0, bytes.byteLength);
  const first = top[0]?.type;
  if (first !== 'styp' && first !== 'moof' && first !== 'sidx') return false;
  const mdat = top.find((b) => b.type === 'mdat');
  const moof = top.find((b) => b.type === 'moof');
  if (!mdat || !moof) return false;
  return boxesIn(view, mdat.start, mdat.end).some((b) => b.type === 'vttc' || b.type === 'vtte');
}

const decode = (view: DataView, box: Box) => new TextDecoder().decode(new Uint8Array(view.buffer, view.byteOffset + box.start, box.end - box.start));

/** Removes the markup WebVTT allows in cue text and decodes its entities. */
export function cleanVttText(text: string): string {
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/&lrm;|&rlm;/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Reads one piece into cues. A piece that isn't WebVTT-in-MP4, or is damaged, gives no cues. */
export function parseMp4Vtt(bytes: Uint8Array): Cue[] {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const top = boxesIn(view, 0, bytes.byteLength);
    const moof = top.find((b) => b.type === 'moof');
    const mdat = top.find((b) => b.type === 'mdat');
    if (!moof || !mdat) return [];

    // The timescale: how many ticks make a second. The "sidx" box says.
    const sidx = top.find((b) => b.type === 'sidx');
    const timescale = sidx ? view.getUint32(sidx.start + 8) || DEFAULT_TIMESCALE : DEFAULT_TIMESCALE;

    const traf = child(view, moof, 'traf');
    const tfhd = traf && child(view, traf, 'tfhd');
    const tfdt = traf && child(view, traf, 'tfdt');
    const trun = traf && child(view, traf, 'trun');
    if (!tfhd || !tfdt || !trun) return [];

    // tfhd: version and flags, track id, then fields the flags switch on.
    const tfhdFlags = view.getUint32(tfhd.start) & 0xffffff;
    let at = tfhd.start + 8;
    if (tfhdFlags & 0x1) at += 8;
    if (tfhdFlags & 0x2) at += 4;
    const defaultDuration = tfhdFlags & 0x8 ? view.getUint32(at) : 0;
    if (tfhdFlags & 0x8) at += 4;
    const defaultSize = tfhdFlags & 0x10 ? view.getUint32(at) : 0;

    // tfdt: when this piece starts. Version 1 uses 64 bits.
    const wide = view.getUint8(tfdt.start) === 1;
    let time = wide ? view.getUint32(tfdt.start + 4) * 2 ** 32 + view.getUint32(tfdt.start + 8) : view.getUint32(tfdt.start + 4);

    // trun: one entry per sample.
    const trunFlags = view.getUint32(trun.start) & 0xffffff;
    const count = view.getUint32(trun.start + 4);
    at = trun.start + 8;
    if (trunFlags & 0x1) at += 4;
    if (trunFlags & 0x4) at += 4;
    const samples: { duration: number; size: number }[] = [];
    for (let i = 0; i < count && at <= trun.end; i++) {
      let duration = defaultDuration;
      let size = defaultSize;
      if (trunFlags & 0x100) {
        duration = view.getUint32(at);
        at += 4;
      }
      if (trunFlags & 0x200) {
        size = view.getUint32(at);
        at += 4;
      }
      if (trunFlags & 0x400) at += 4;
      if (trunFlags & 0x800) at += 4;
      samples.push({ duration, size });
    }

    const cues: Cue[] = [];
    let sampleAt = mdat.start;
    for (const sample of samples) {
      const begin = time / timescale;
      const end = (time + sample.duration) / timescale;
      time += sample.duration;
      const sampleEnd = Math.min(sampleAt + sample.size, mdat.end);
      const texts: string[] = [];
      for (const cue of boxesIn(view, sampleAt, sampleEnd)) {
        if (cue.type !== 'vttc') continue;
        const payload = child(view, cue, 'payl');
        if (payload) texts.push(cleanVttText(decode(view, payload)));
      }
      sampleAt = sampleEnd;
      const lines = texts
        .join('\n')
        .split('\n')
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      if (lines.length === 0 || end <= begin) continue;
      const runs: Run[][] = lines.map((l) => [{ text: l }]);
      cues.push({ id: `mv${cues.length}`, begin, end, text: lines.join('\n'), lines: runs });
    }
    return cues;
  } catch {
    return [];
  }
}

/** Bytes carried as text, so a piece can travel in a message that holds a string. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function base64ToBytes(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

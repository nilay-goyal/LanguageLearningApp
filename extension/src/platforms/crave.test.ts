// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { CueStore } from '../subtitles/cueStore';
import { base64ToBytes, bytesToBase64, cleanVttText, isMp4Vtt, parseMp4Vtt } from '../subtitles/mp4vtt';
import { parseSubtitle } from '../subtitles/parse';
import { craveAdapter, craveEpisodeNumber, craveResumeUrl, describeCraveRequest } from './crave';

// ---- A piece shaped like Crave's (checked 2026-11-07), built byte by byte. The words are made up. ----
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const box = (type: string, ...parts: number[][]): number[] => {
  const body = parts.flat();
  return [...u32(8 + body.length), ...ascii(type), ...body];
};
const text = (s: string) => [...new TextEncoder().encode(s)];

interface Sample {
  duration: number;
  /** Omitted for an empty cue. */
  text?: string;
}

function piece(start: number, samples: Sample[], opts: { timescale?: number; wideTime?: boolean } = {}): Uint8Array {
  const { timescale = 90_000, wideTime = false } = opts;
  const payloads = samples.map((s) => (s.text === undefined ? box('vtte') : box('vttc', box('sttg', text('line:90%')), box('payl', text(s.text)))));
  const sidx = box('sidx', [0, 0, 0, 0], u32(1), u32(timescale), u32(start), u32(0), [0, 0], [0, 1], u32(0), u32(0), u32(0));
  const tfhd = box('tfhd', [0, 2, 0, 0], u32(1), u32(1));
  const tfdt = wideTime ? box('tfdt', [1, 0, 0, 0], u32(0), u32(start)) : box('tfdt', [0, 0, 0, 0], u32(start));
  // flags 0x301: data offset, sample duration, sample size.
  const trun = box('trun', [0, 0, 3, 1], u32(samples.length), u32(0), ...samples.flatMap((s, i) => [u32(s.duration), u32(payloads[i]!.length)]));
  const moof = box('moof', box('mfhd', [0, 0, 0, 0], u32(1)), box('traf', tfhd, tfdt, trun));
  return Uint8Array.from([...box('styp', ascii('msdh'), u32(0), ascii('msdh')), ...sidx, ...moof, ...box('mdat', ...payloads)]);
}

describe('WebVTT in MP4 pieces', () => {
  it('turn the cue samples into cues on the video clock, skipping empty samples', () => {
    const cues = parseMp4Vtt(piece(540_540, [{ duration: 90_000 }, { duration: 180_000, text: 'Made up words.' }, { duration: 90_000 }, { duration: 135_000, text: 'Second one.' }]));
    expect(cues.map((c) => c.text)).toEqual(['Made up words.', 'Second one.']);
    // The piece starts at 540540 / 90000 = 6.006 s; the empty sample takes the first second.
    expect(cues[0]!.begin).toBeCloseTo(7.006, 3);
    expect(cues[0]!.end).toBeCloseTo(9.006, 3);
    expect(cues[1]!.begin).toBeCloseTo(10.006, 3);
    expect(cues[1]!.end).toBeCloseTo(11.506, 3);
  });

  it('read a start time held in 64 bits, and use the timescale the piece declares', () => {
    const [cue] = parseMp4Vtt(piece(5_000, [{ duration: 2_000, text: 'Slow clock.' }], { timescale: 1000, wideTime: true }));
    expect(cue!.begin).toBeCloseTo(5, 3);
    expect(cue!.end).toBeCloseTo(7, 3);
  });

  it('strip markup, decode entities and split lines', () => {
    expect(cleanVttText('<i>Hello</i> &amp; <c.yellow>bye</c> &lt;3')).toBe('Hello & bye <3');
    const [cue] = parseMp4Vtt(piece(0, [{ duration: 90_000, text: 'First line\nSecond   line' }]));
    expect(cue!.text).toBe('First line\nSecond line');
    expect(cue!.lines).toHaveLength(2);
  });

  it('are recognised by their boxes, and nothing else is', () => {
    expect(isMp4Vtt(piece(0, [{ duration: 1, text: 'x' }]))).toBe(true);
    expect(isMp4Vtt(piece(0, [{ duration: 1 }]))).toBe(true);
    expect(isMp4Vtt(new TextEncoder().encode('<tt xmlns="http://www.w3.org/ns/ttml"></tt>'))).toBe(false);
    expect(isMp4Vtt(Uint8Array.from([...box('styp', ascii('msdh')), ...box('moof'), ...box('mdat', [1, 2, 3, 4, 5, 6, 7, 8, 9])]))).toBe(false);
    expect(isMp4Vtt(new Uint8Array(4))).toBe(false);
  });

  it('give no cues for damaged or foreign bytes, without throwing', () => {
    expect(parseMp4Vtt(new Uint8Array(0))).toEqual([]);
    expect(parseMp4Vtt(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]))).toEqual([]);
    expect(parseMp4Vtt(piece(0, [{ duration: 90_000, text: 'ok' }]).slice(0, 60))).toEqual([]);
  });

  it('travel as text and come back the same', () => {
    const bytes = piece(0, [{ duration: 90_000, text: 'Round trip.' }]);
    expect([...base64ToBytes(bytesToBase64(bytes))]).toEqual([...bytes]);
    const parsed = parseSubtitle('mp4vtt', bytesToBase64(bytes));
    expect(parsed).toMatchObject({ language: null, absolute: true, piece: true });
    expect(parsed.cues.map((c) => c.text)).toEqual(['Round trip.']);
  });
});

describe('gathering pieces into one timeline', () => {
  const cues = (start: number, ...words: string[]) => parseMp4Vtt(piece(start, words.map((w) => ({ duration: 90_000, text: w }))));

  it('puts every piece on the same live timeline, in order, with nothing counted twice', () => {
    const store = new CueStore();
    expect(store.addPiece(cues(540_540, 'Later piece.'))).toBe(1);
    expect(store.addPiece(cues(0, 'Early piece.'))).toBe(1);
    // The player can fetch a piece again after a seek.
    expect(store.addPiece(cues(0, 'Early piece.'))).toBe(0);
    expect(store.timeline().map((c) => c.text)).toEqual(['Early piece.', 'Later piece.']);
    expect(store.activeAt(0.5).map((c) => c.text)).toEqual(['Early piece.']);
    expect(store.activeAt(6.5).map((c) => c.text)).toEqual(['Later piece.']);
  });

  it('changes the layout key when a piece adds cues, so lines are rebuilt, and starts over for the next episode', () => {
    const store = new CueStore();
    store.addPiece(cues(0, 'One.'));
    const before = store.layoutKey();
    store.addPiece(cues(540_540, 'Two.'));
    expect(store.layoutKey()).not.toBe(before);
    store.nextEpisode();
    expect(store.timeline()).toEqual([]);
  });
});

describe('Crave subtitle addresses', () => {
  const base = 'https://stream.video.9c9media.com/video/v1/AAAA/dash/widevine/zbest-1/BBBB/';
  it('take the English subtitle pieces and name their language', () => {
    expect(describeCraveRequest(`${base}textbox-ffa6v1-english-primary-4096/1/90000/540540.m4s?pnkh=x`)).toEqual({ language: 'en' });
    expect(describeCraveRequest(`${base}textbox-ffa6v1-french-primary-4096/1/90000/0.m4s`)).toEqual({ language: 'fr' });
  });

  it('ignore video, audio, thumbnails and unknown languages', () => {
    expect(describeCraveRequest(`${base}h264-ffa6v1-24p-primary-800000/1/90000/0.m4v`)).toBeNull();
    expect(describeCraveRequest(`${base}aac-ffa6v1-english-primary-128000/1/90000/0.m4a`)).toBeNull();
    expect(describeCraveRequest(`${base}vtt/none/jpeg/manifest.vtt`)).toBeNull();
    expect(describeCraveRequest(`${base}textbox-ffa6v1-klingon-primary-4096/1/90000/0.m4s`)).toBeNull();
    expect(describeCraveRequest('not a url')).toBeNull();
  });
});

describe('Crave pages', () => {
  const at = (path: string) => window.history.pushState({}, '', path);
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('reads the episode number from a play address only', () => {
    expect(craveEpisodeNumber('/en/play/swat-exiles/take-the-shot-s1e2-3442022')).toBe('3442022');
    expect(craveEpisodeNumber('/fr/play/show/episode-s2e10-99887766')).toBe('99887766');
    expect(craveEpisodeNumber('/en/series/swat-exiles-61996')).toBeNull();
    expect(craveEpisodeNumber('/en')).toBeNull();
  });

  it('describes an episode page, and nothing on the others', () => {
    at('/en/play/swat-exiles/take-the-shot-s1e2-3442022?x=1');
    expect(craveAdapter.isWatchPage()).toBe(true);
    expect(craveAdapter.episodeId()).toBe('cv:3442022');
    expect(craveAdapter.resumePath()).toBe(craveResumeUrl('/en/play/swat-exiles/take-the-shot-s1e2-3442022'));
    at('/en/series/swat-exiles-61996');
    expect(craveAdapter.isWatchPage()).toBe(false);
    expect(craveAdapter.episodeId()).toBeNull();
    expect(craveAdapter.resumePath()).toBeNull();
  });

  it('finds the player\'s video inside its container', () => {
    document.body.innerHTML = '<div id="video-element-container-abc"><video id="main"></video></div><video id="other"></video>';
    expect(craveAdapter.video()?.id).toBe('main');
  });
});

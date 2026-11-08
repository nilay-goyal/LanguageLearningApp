// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { isJson3, parseJson3 } from '../subtitles/json3';
import { CueStore } from '../subtitles/cueStore';
import { parseSubtitle } from '../subtitles/parse';
import { installNetworkHook, looksLikeText, sniffFormat } from './hookKit';
import { describeYoutubeRequest, youtubeAdapter, youtubeResumeUrl, youtubeVideoId } from './youtube';
import { chooseEnglishCaption } from './youtubeTracks';

const file = (events: object[]) => JSON.stringify({ wireMagic: 'pb3', pens: [{}], wsWinStyles: [{}], wpWinPositions: [{}], events });
const seg = (text: string) => ({ utf8: text });

describe('YouTube caption files (json3)', () => {
  it('reads timed captions in milliseconds into cues in seconds', () => {
    const cues = parseJson3(file([{ tStartMs: 1500, dDurationMs: 2000, segs: [seg('Hello there.')] }, { tStartMs: 4000, dDurationMs: 1000, segs: [seg('Bye.')] }]));
    expect(cues.map((c) => [c.begin, c.end, c.text])).toEqual([
      [1.5, 3.5, 'Hello there.'],
      [4, 5, 'Bye.'],
    ]);
    expect(cues[0]!.lines).toEqual([[{ text: 'Hello there.' }]]);
  });

  it('joins segments and splits lines at line feeds', () => {
    const [cue] = parseJson3(file([{ tStartMs: 0, dDurationMs: 3000, segs: [seg('First '), seg('part\n'), seg('second line')] }]));
    expect(cue!.text).toBe('First part\nsecond line');
    expect(cue!.lines).toHaveLength(2);
  });

  it('skips window-only events, empty text and events with no start', () => {
    const cues = parseJson3(file([{ tStartMs: 0, dDurationMs: 0, id: 1 }, { tStartMs: 10, dDurationMs: 100, segs: [seg('\n')] }, { dDurationMs: 100, segs: [seg('No start')] }, { tStartMs: 500, dDurationMs: 100, segs: [seg('Kept')] }]));
    expect(cues.map((c) => c.text)).toEqual(['Kept']);
  });

  it('gives a caption with no length a short one, and sorts by time', () => {
    const cues = parseJson3(file([{ tStartMs: 9000, segs: [seg('Later')] }, { tStartMs: 1000, dDurationMs: 500, segs: [seg('Earlier')] }]));
    expect(cues.map((c) => c.text)).toEqual(['Earlier', 'Later']);
    expect(cues[1]!.end - cues[1]!.begin).toBeGreaterThan(0);
  });

  it('gives no cues for anything that is not a caption file', () => {
    expect(parseJson3('not json')).toEqual([]);
    expect(parseJson3('{}')).toEqual([]);
    expect(parseJson3('')).toEqual([]);
  });

  it('is recognised by how it starts, and nothing else is', () => {
    expect(isJson3(file([]))).toBe(true);
    expect(isJson3('{"other":1}')).toBe(false);
    expect(isJson3('<tt xmlns="http://www.w3.org/ns/ttml"></tt>')).toBe(false);
    expect(isJson3('WEBVTT')).toBe(false);
  });

  it('goes through the shared parser as an absolute file with no stated language', () => {
    const parsed = parseSubtitle('json3', file([{ tStartMs: 0, dDurationMs: 1000, segs: [seg('Hi')] }]));
    expect(parsed).toMatchObject({ language: null, absolute: true });
    expect(parsed.cues).toHaveLength(1);
  });

  it('is placed at once even when the video is short', () => {
    const store = new CueStore();
    const cues = parseJson3(file([{ tStartMs: 1000, dDurationMs: 2000, segs: [seg('A short video.')] }]));
    expect(store.addChunk(cues, true)).toBe(true);
    expect(store.activeAt(2).map((c) => c.text)).toEqual(['A short video.']);
    // The same short file from another source is not live until a caption proves it.
    const other = new CueStore();
    other.addChunk(cues);
    expect(other.activeAt(2)).toEqual([]);
  });
});

describe('YouTube pages', () => {
  const at = (path: string, search = '') => {
    window.history.pushState({}, '', path + search);
    return youtubeAdapter;
  };

  it('reads the video id from /watch only', () => {
    expect(youtubeVideoId('/watch', '?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('/watch', '?v=dQw4w9WgXcQ&t=30s&list=PL1')).toBe('dQw4w9WgXcQ');
    expect(youtubeVideoId('/shorts/abcdefghijk', '')).toBeNull();
    expect(youtubeVideoId('/', '')).toBeNull();
    expect(youtubeVideoId('/watch', '?v=short')).toBeNull();
    expect(youtubeVideoId('/watch', '')).toBeNull();
  });

  it('describes a watch page, with the id namespaced and a resume address that keeps nothing else', () => {
    const a = at('/watch', '?v=dQw4w9WgXcQ&t=99&list=PL1');
    expect(a.isWatchPage()).toBe(true);
    expect(a.pageKey()).toBe('dQw4w9WgXcQ');
    expect(a.episodeId()).toBe('yt:dQw4w9WgXcQ');
    expect(a.resumePath()).toBe(youtubeResumeUrl('dQw4w9WgXcQ'));
    expect(a.resumePath()).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });

  it('is not a watch page on the home page or Shorts', () => {
    for (const path of ['/', '/feed/subscriptions', '/shorts/abcdefghijk']) {
      const a = at(path);
      expect(a.isWatchPage()).toBe(false);
      expect(a.episodeId()).toBeNull();
      expect(a.resumePath()).toBeNull();
    }
  });

  it('notices an ad from the player\'s class', () => {
    document.body.innerHTML = '<div id="movie_player"><video class="html5-main-video"></video></div>';
    expect(youtubeAdapter.adPlaying()).toBe(false);
    document.getElementById('movie_player')!.classList.add('ad-showing');
    expect(youtubeAdapter.adPlaying()).toBe(true);
    expect(youtubeAdapter.video()).not.toBeNull();
  });
});

describe('YouTube caption requests', () => {
  const base = 'https://www.youtube.com/api/timedtext?v=abc&';
  it('takes person-made captions and names the language asked for', () => {
    expect(describeYoutubeRequest(`${base}lang=en&fmt=json3`)).toEqual({ language: 'en' });
    expect(describeYoutubeRequest(`${base}lang=es-419&fmt=json3`)).toEqual({ language: 'es-419' });
  });

  it('names the translated language when YouTube translated the track', () => {
    expect(describeYoutubeRequest(`${base}lang=de&tlang=en&fmt=json3`)).toEqual({ language: 'en' });
  });

  it('ignores auto-generated captions and every other address', () => {
    expect(describeYoutubeRequest(`${base}lang=en&kind=asr&fmt=json3`)).toBeNull();
    expect(describeYoutubeRequest('https://www.youtube.com/youtubei/v1/player')).toBeNull();
    expect(describeYoutubeRequest('not a url')).toBeNull();
  });
});

describe('choosing the English captions', () => {
  const tracks = [{ languageCode: 'de-DE' }, { languageCode: 'en-GB' }, { languageCode: 'en', kind: 'asr' }, { languageCode: 'en' }];

  it('keeps a person-made English track that is already on', () => {
    expect(chooseEnglishCaption({ languageCode: 'en-GB' }, tracks)).toBe('keep');
  });

  it('prefers plain English, then any English, and never auto-generated', () => {
    expect(chooseEnglishCaption({}, tracks)).toEqual({ languageCode: 'en' });
    expect(chooseEnglishCaption({ languageCode: 'de-DE' }, tracks)).toEqual({ languageCode: 'en' });
    expect(chooseEnglishCaption({}, [{ languageCode: 'en-GB' }])).toEqual({ languageCode: 'en-GB' });
    expect(chooseEnglishCaption({ languageCode: 'en', kind: 'asr' }, [{ languageCode: 'en', kind: 'asr' }])).toBeNull();
  });

  it('says there is none when there are no captions or only other languages', () => {
    expect(chooseEnglishCaption({}, [])).toBeNull();
    expect(chooseEnglishCaption({}, [{ languageCode: 'ja' }])).toBeNull();
  });
});

describe('the shared network hook with json3', () => {
  it('sniffs json3 only when asked for it, and decodes binary that starts with a brace', () => {
    expect(sniffFormat(file([]), ['json3'])).toBe('json3');
    expect(sniffFormat(file([]), ['ttml'])).toBeNull();
    expect(looksLikeText('{"wireMagic"')).toBe(true);
    expect(looksLikeText('<tt')).toBe(true);
    expect(looksLikeText('\u0000\u0001ftyp')).toBe(false);
  });

  it('forwards caption files with the language the request named, and drops requests it is told to ignore', () => {
    const sent: { format: string; language?: string | null }[] = [];
    class FakeXhr {
      responseType = '';
      responseText = '';
      responseURL = '';
      private listeners: (() => void)[] = [];
      addEventListener(_: string, f: () => void) {
        this.listeners.push(f);
      }
      send() {
        this.listeners.forEach((f) => f());
      }
    }
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    try {
      installNetworkHook(['json3'], (m) => sent.push({ format: m.format, language: m.language }), describeYoutubeRequest);
      const run = (url: string) => {
        const x = new XMLHttpRequest() as unknown as FakeXhr;
        x.responseText = file([{ tStartMs: 0, dDurationMs: 1, segs: [seg('x')] }]);
        x.responseURL = url;
        x.send();
      };
      run('https://www.youtube.com/api/timedtext?lang=en&fmt=json3');
      run('https://www.youtube.com/api/timedtext?lang=en&kind=asr&fmt=json3');
      expect(sent).toEqual([{ format: 'json3', language: 'en' }]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

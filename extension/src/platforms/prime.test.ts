// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { CueStore } from '../subtitles/cueStore';
import { parseSubtitle } from '../subtitles/parse';
import { looksLikeSubtitleUrl, sniffFormat } from './hookKit';
import { primeAdapter, primeResumeUrl, primeTitleId } from './prime';

// Prime's file shape (checked 2026-11-07): TTML 2, English, clock times from 0, one region, spans and line breaks.
// The words are made up.
const FILE = `<?xml version="1.0" encoding="UTF-8"?>
<tt ttp:version="2" xml:lang="en-US" xmlns="http://www.w3.org/ns/ttml" xmlns:ttm="http://www.w3.org/ns/ttml#metadata" xmlns:ttp="http://www.w3.org/ns/ttml#parameter" xmlns:tts="http://www.w3.org/ns/ttml#styling">
<head><styling><style xml:id="s1" tts:color="white"/></styling><layout><region xml:id="r1"/></layout></head>
<body><div>
<p begin="00:00:09.664" end="00:00:13.116" region="r1" style="s1"><span>Made up line one.</span></p>
<p begin="00:01:16.671" end="00:01:17.569" region="r1" style="s1"><span>Two lines</span><br/><span>in one caption.</span></p>
<p begin="01:39:32.621" end="01:39:36.280" region="r1" style="s1"><span>The last one.</span></p>
</div></body></tt>`;

describe('Prime subtitle files', () => {
  it('are plain TTML the existing reader understands, with times from the start of the film', () => {
    expect(sniffFormat(FILE, ['ttml'])).toBe('ttml');
    const { cues, language, absolute } = parseSubtitle('ttml', FILE);
    expect(language).toBe('en-US');
    expect(absolute).toBe(false);
    expect(cues.map((c) => c.text)).toEqual(['Made up line one.', 'Two lines\nin one caption.', 'The last one.']);
    const times = cues.flatMap((c) => [c.begin, c.end]);
    [9.664, 13.116, 76.671, 77.569, 5972.621, 5976.28].forEach((want, i) => expect(times[i]).toBeCloseTo(want, 3));
  });

  it('are placed at once, because a whole film is long enough to be trusted', () => {
    const store = new CueStore();
    store.addChunk(parseSubtitle('ttml', FILE).cues);
    expect(store.activeAt(10).map((c) => c.text)).toEqual(['Made up line one.']);
  });

  it('are recognised by address even though Prime serves them as binary', () => {
    expect(looksLikeSubtitleUrl('https://cf-timedtext.aux.pv-cdn.net/3a63/c2de/d0a5.ttml2')).toBe(true);
    expect(looksLikeSubtitleUrl('https://x.example/a.vtt?token=1')).toBe(true);
    expect(looksLikeSubtitleUrl('https://x.example/video/segment1.m4s')).toBe(false);
  });
});

describe('Prime pages', () => {
  const at = (path: string) => window.history.pushState({}, '', path);
  const play = (seconds = 5980) => {
    document.body.innerHTML = '<div id="dv-web-player-2" class="dv-player-fullscreen"><video></video></div><div class="draper-player-container"><video></video></div>';
    const real = document.querySelector('.dv-player-fullscreen video') as HTMLVideoElement;
    Object.defineProperty(real, 'duration', { value: seconds, configurable: true });
  };
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('reads the title id from /detail pages only', () => {
    expect(primeTitleId('/detail/0NNBEHQIY647BEZW63WFQXJA7V')).toBe('0NNBEHQIY647BEZW63WFQXJA7V');
    expect(primeTitleId('/detail/0NNBEHQIY647BEZW63WFQXJA7V/ref=atv_x')).toBe('0NNBEHQIY647BEZW63WFQXJA7V');
    expect(primeTitleId('/storefront')).toBeNull();
    expect(primeTitleId('/detail/short')).toBeNull();
  });

  it('is a watch page only while the full-screen player has a video, and it ignores the hidden trailer', () => {
    at('/detail/0NNBEHQIY647BEZW63WFQXJA7V');
    expect(primeAdapter.isWatchPage()).toBe(false);
    expect(primeAdapter.episodeId()).toBeNull();
    play();
    expect(primeAdapter.isWatchPage()).toBe(true);
    expect(primeAdapter.video()?.duration).toBe(5980);
    expect(primeAdapter.episodeId()).toBe('pv:0NNBEHQIY647BEZW63WFQXJA7V');
    expect(primeAdapter.pageKey()).toBe('0NNBEHQIY647BEZW63WFQXJA7V');
  });

  it('resumes at the title page and keeps nothing else from the address', () => {
    at('/detail/0NNBEHQIY647BEZW63WFQXJA7V?jic=8&ref_=x');
    expect(primeAdapter.resumePath()).toBe(primeResumeUrl('0NNBEHQIY647BEZW63WFQXJA7V'));
    expect(primeAdapter.resumePath()).toBe('https://www.primevideo.com/detail/0NNBEHQIY647BEZW63WFQXJA7V');
    at('/storefront');
    expect(primeAdapter.resumePath()).toBeNull();
  });

  it('reads only the caption text on screen, from the player that holds it', () => {
    play();
    const player = primeAdapter.native.watch!()!;
    expect(player.classList.contains('dv-player-fullscreen')).toBe(true);
    player.insertAdjacentHTML('beforeend', '<button>Menu</button><p><span><span class="atvwebplayersdk-captions-text">First</span></span><span><span class="atvwebplayersdk-captions-text">Second</span></span></p>');
    expect(primeAdapter.native.read!(player)).toBe('First\nSecond');
  });
});

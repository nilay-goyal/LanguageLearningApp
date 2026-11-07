// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseSubtitle } from '../subtitles/parse';
import { looksLikeText, sniffFormat } from './hookKit';
import { ADAPTERS, adapterForHost, ALL_MATCHES } from './index';
import { isNetflixWatchPath, netflixAdapter, netflixEpisodeId, netflixResumePath } from './netflix';

describe('Netflix adapter', () => {
  it('reads the episode id from a watch path', () => {
    expect(netflixEpisodeId('/watch/80192098')).toBe('80192098');
    expect(netflixEpisodeId('/watch/80192098/')).toBe('80192098');
    expect(netflixEpisodeId('/browse')).toBeNull();
    expect(netflixEpisodeId('/watch/abc')).toBeNull();
    expect(netflixEpisodeId('/watch/')).toBeNull();
    expect(netflixEpisodeId('/watch/1234567890123')).toBe('123456789012');
  });

  it('keeps just the watch path to resume', () => {
    expect(netflixResumePath('/watch/80192098')).toBe('/watch/80192098');
    expect(netflixResumePath('/title/80192098')).toBeNull();
  });

  it('knows a watch page from the rest of the site', () => {
    expect(isNetflixWatchPath('/watch/80192098')).toBe(true);
    expect(isNetflixWatchPath('/watch')).toBe(true);
    expect(isNetflixWatchPath('/browse')).toBe(false);
    expect(isNetflixWatchPath('/title/80192098')).toBe(false);
    expect(isNetflixWatchPath('/watchlist')).toBe(false);
  });

  it('says where its captions are, and that no ad is playing', () => {
    expect(netflixAdapter.native).toEqual({ root: '.player-timedtext', text: '.player-timedtext-text-container', style: 'span span' });
    expect(netflixAdapter.adPlaying()).toBe(false);
    expect(netflixAdapter.id).toBe('netflix');
  });
});

describe('choosing an adapter', () => {
  it('picks the adapter whose host matches, and none for other sites', () => {
    expect(adapterForHost('www.netflix.com')?.id).toBe('netflix');
    expect(adapterForHost('example.com')).toBeNull();
    expect(adapterForHost('evil-netflix.com')).toBeNull();
    expect(adapterForHost('www.netflix.com.evil.example')).toBeNull();
  });

  it('lists every pattern for the manifest, with no two services claiming the same host', () => {
    expect(ALL_MATCHES).toContain('https://www.netflix.com/*');
    const hosts = ADAPTERS.flatMap((a) => a.matches.map((m) => m.replace(/^[^:]+:\/\//, '').split('/')[0]));
    expect(new Set(hosts).size).toBe(hosts.length);
  });
});

describe('recognising subtitle files', () => {
  const ttml = '<?xml version="1.0"?><tt xmlns="http://www.w3.org/ns/ttml" xml:lang="en"><body><div><p begin="0s" end="2s">Hello</p></div></body></tt>';

  it('recognises TTML and nothing else yet', () => {
    expect(sniffFormat(ttml, ['ttml'])).toBe('ttml');
    expect(sniffFormat(ttml, [])).toBeNull();
    expect(sniffFormat('{"events":[]}', ['ttml'])).toBeNull();
    expect(sniffFormat('<html><body>not subtitles</body></html>', ['ttml'])).toBeNull();
    expect(sniffFormat('', ['ttml'])).toBeNull();
  });

  it('only decodes binary responses that start like text', () => {
    expect(looksLikeText('  <?xml version="1.0"?>')).toBe(true);
    expect(looksLikeText('\u0000\u0000\u0000 ftypmp42')).toBe(false);
  });

  it('turns a TTML file into cues and says its language', () => {
    const parsed = parseSubtitle('ttml', ttml);
    expect(parsed.language).toBe('en');
    expect(parsed.cues).toHaveLength(1);
    expect(parsed.cues[0]).toMatchObject({ text: 'Hello', begin: 0, end: 2 });
  });
});

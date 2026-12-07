# Streaming services: what each one really does

Findings from inspecting each service in a signed-in browser. Structure only; no subtitle text was recorded.
Each service has a date checked, because these sites change without notice.

## Netflix (supported)

- Subtitles: one TTML file per episode, over XHR/fetch.
- Track control: the player's internal API (`setTimedTextTrack`).
- Native captions: `.player-timedtext`.

## YouTube (built, checked 2026-11-07, not yet watched end to end)

- **Delivery:** the player requests `/api/timedtext?...&lang=<code>&fmt=json3` over **XHR** and gets one JSON file for
  the whole video. Times are milliseconds on the video's own clock (the spike's file ended just before the video did).
- **We cannot request the file ourselves.** A direct `fetch` of the track's URL from the page returns an empty
  200, even with the player's extra parameters. So the extension only listens to the player's own request.
- **File shape:** `{wireMagic: "pb3", pens, wsWinStyles, wpWinPositions, events[]}`. Each caption event has
  `tStartMs`, `dDurationMs` and `segs[{utf8}]`. Events with no `segs` describe windows and are skipped. The file does
  not say its language; the request's `lang` (and `tlang` for a machine translation) does.
- **Track control:** `#movie_player.setOption('captions','track',{languageCode})`, after `loadModule('captions')`.
  Changing the track makes the player request that track's file. The track list comes from
  `getPlayerResponse().captions.playerCaptionsTracklistRenderer.captionTracks` (`kind: "asr"` marks auto-generated).
- **Auto-generated captions are never used** (rough, no sentences). A video with only those is left alone.
- **Native captions:** `.ytp-caption-window-container` > `.caption-window` > `.ytp-caption-segment`.
- **Ads:** `#movie_player` gets the class `ad-showing`.
- **Navigation:** single-page; the video id (`?v=`) changes without a reload. Shorts and the home page are not watch pages.
- **Episode id sent to the translator:** `yt:<video id>`. "Resume" saves `https://www.youtube.com/watch?v=<id>`.
- **2026-12-01 automated check:** the dev build loaded on a real watch page in Playwright's Chromium (headless). The extension started, switched the player's caption setting to English and the video played, but YouTube answered every `/api/timedtext` request with an empty 200 (no caption file), so no captions reached the extension and nothing was drawn. This is probably YouTube treating the automated browser differently; it has not been tried in a normal signed-in Chrome. It ships as a beta ("some videos"). If real Chrome also gets no captions, switch it back to "Coming soon".
- **Not verified yet:** a full watched video in the real browser, seeking, ads on a video with ads, embedded players.

## Prime Video (built, checked 2026-11-07 on primevideo.com, not yet watched end to end)

- **Delivery:** a standard **TTML** file (`.ttml2`, namespace `http://www.w3.org/ns/ttml`, `xml:lang="en-US"`) from
  `cf-timedtext.aux.pv-cdn.net`, with clock times from 0 across the whole film. The existing TTML reader handles it.
- **It is served as `application/octet-stream`**, so the hook recognises it by its `.ttml2` address, not its type.
- **Track control:** none. There is no player API we could find; the viewer turns subtitles on with the player's button
  (a toggle). The extension only listens. A prompt asking for this is on the design list.
- **The player:** opens over `/detail/<id>` (the address does not change). It is `#dv-web-player-2.dv-player-fullscreen`.
  A second, hidden trailer player with its own `<video>` is on the page, so the adapter picks the video that has a length.
- **Native captions:** only `.atvwebplayersdk-captions-text` is a stable class (white Arial, with a half-black background).
  Everything above it has scrambled names, so the extension watches `.dv-player-fullscreen` and reads those spans.
- **Episode id sent to the translator:** `pv:<title id>`. "Resume" opens the title's detail page.
- **Not verified:** ads (the title checked has an ad-free upsell, so ads exist; no ad was seen, so `adPlaying` is always
  false), TV series (does the address change per episode?), the amazon.com and amazon.ca video pages (only primevideo.com
  is covered), how the controls behave in other regions.

## Crave (built, checked 2026-11-07 on crave.ca, free tier, not yet watched end to end)

- **Player:** Shaka (DASH), Bell Media's "webjasper" wrapper. Segments are fetched with **`fetch`**.
- **Delivery:** the manifest (`.mpd`) lists a `text` track as `wvtt`, WebVTT inside MP4. Each piece is a few hundred
  bytes: `styp, sidx, moof[mfhd, traf[tfhd, tfdt, trun]], mdat[vtte | vttc[sttg, payl]…]`. Pieces last 5 to 8 seconds
  and are fetched ahead of playback. `tfdt` is 64-bit, `tfhd` flags are `0x20000` and `trun` flags `0xf01`; the
  timescale (90,000) is in `sidx`. Times are on the video's own clock.
- **Do not confuse with** `…/vtt/none/jpeg/manifest.vtt`: that is a thumbnail-sprite track, not subtitles.
- **Which language:** the piece's address carries the track id (`textbox-<hash>-english-primary-<n>`), which spells the
  language out. Anything that does not say a known language is ignored, never taken for English.
- **Track control:** none. Captions are on by default and the Shaka object is not reachable, so the extension listens.
- **Native captions:** `.shaka-text-container` > `div` > `span` (white, Open Sans 700, 30px at a 684px-high video).
- **Pages:** an episode is `/en/play/<show>/<name>-s1e2-<number>`; "Resume" saves that address. Episode id: `cv:<number>`.
- **Not verified:** ads on the free tier (`adPlaying` is always false), a title with several subtitle languages, the
  French site (`/fr/`), seeking far ahead (pieces are fetched again), long-run performance of rebuilding lines as pieces arrive.

## Disney+

Not checked: no account to inspect with. The same approach (find the subtitle requests, then write an adapter) applies,
and it probably also uses WebVTT pieces. Someone signed in needs to run the spike.

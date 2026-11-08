// YouTube's caption format ("json3"): one JSON file for the whole video, with times in milliseconds on the
// video's own clock. Each event is a caption with text segments; events with no segments only describe
// windows and styles.
import type { Cue, Run } from './ttml';

interface Json3Seg {
  utf8?: string;
}

interface Json3Event {
  tStartMs?: number;
  dDurationMs?: number;
  segs?: Json3Seg[];
}

/** Whether a downloaded text is a json3 caption file, judged from how it starts. */
export function isJson3(text: string): boolean {
  const start = text.slice(0, 200).trimStart();
  return start.startsWith('{') && /"wireMagic"\s*:\s*"pb3"/.test(start) || (start.startsWith('{') && /"events"\s*:\s*\[/.test(text.slice(0, 4000)) && text.slice(0, 4000).includes('"tStartMs"'));
}

const clean = (s: string) => s.replace(/​| /g, ' ');

/** Reads a json3 file into cues. A file that doesn't parse gives no cues. */
export function parseJson3(body: string): Cue[] {
  let events: Json3Event[];
  try {
    const parsed = JSON.parse(body) as { events?: Json3Event[] };
    events = Array.isArray(parsed.events) ? parsed.events : [];
  } catch {
    return [];
  }

  const cues: Cue[] = [];
  for (const e of events) {
    if (!Array.isArray(e.segs) || typeof e.tStartMs !== 'number') continue;
    // Segments hold the words; a segment that is just a line feed separates lines.
    const text = clean(e.segs.map((s) => s.utf8 ?? '').join(''));
    const lines = text
      .split('\n')
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) continue;
    const begin = e.tStartMs / 1000;
    // A caption with no stated length stays up for a short while.
    const end = begin + (typeof e.dDurationMs === 'number' && e.dDurationMs > 0 ? e.dDurationMs / 1000 : 2);
    const runs: Run[][] = lines.map((l) => [{ text: l }]);
    cues.push({ id: `yt${cues.length}`, begin, end, text: lines.join('\n'), lines: runs });
  }
  return cues.sort((a, b) => a.begin - b.begin);
}

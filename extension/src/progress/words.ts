// Every word the learner has met, and how well they know it (V9WordList). Only the word and its English meaning
// are kept, never subtitle lines, and nothing about where it was seen.
//
// Strength has four steps: Fading, Learning, Getting there, Known. It goes up each time they see the word
// without looking it up, or get it right in a quick check; it goes down when they hover it to look it up or get
// it wrong; and it fades when they haven't seen it for a while. The numbers below are first guesses to tune with
// real use.
import { unitKey } from '../study/exposure';
import { dayKey } from './dates';
import type { Progress, WordRecord } from './types';

export type Strength = 1 | 2 | 3 | 4;
export const STRENGTH_LABELS: Record<Strength, string> = { 1: 'Fading', 2: 'Learning', 3: 'Getting there', 4: 'Known' };

/** A score at or above each of these is the next step: 1 Learning, 3 Getting there, 6 Known. */
export const STEP_AT = [1, 3, 6] as const;
/** What one showing without a look-up adds (three showings are worth one point)... */
export const SEEN_GAIN = 1 / 3;
/** ...but at most this much from showings in one day, so a word said ten times in one episode isn't "known". */
export const SEEN_DAY_CAP = 1;
export const HOVER_LOSS = 1;
export const CHECK_GAIN = 2;
export const CHECK_LOSS = 1;
/** A word not seen for a week loses a point, for each week. */
export const DECAY_PER_WEEK = 1;
export const MAX_SCORE = 10;
/** The most words kept per language. Saved words are never dropped. */
export const MAX_WORDS = 3000;

const DAY_MS = 24 * 3600 * 1000;

export const keyOfWord = (w: { french: string; english: string }): string => unitKey(w.french, w.english);

const clamp = (n: number) => Math.max(0, Math.min(MAX_SCORE, n));

/** The score after the weeks it has gone unseen. */
export function effectiveScore(w: WordRecord, now: number): number {
  const weeks = Math.floor(Math.max(0, now - w.lastSeen) / (7 * DAY_MS));
  return clamp(w.score - weeks * DECAY_PER_WEEK);
}

export function strengthOf(w: WordRecord, now: number): Strength {
  const s = effectiveScore(w, now);
  return s >= STEP_AT[2] ? 4 : s >= STEP_AT[1] ? 3 : s >= STEP_AT[0] ? 2 : 1;
}

function fresh(word: { french: string; english: string }, now: number): WordRecord {
  return { french: word.french, english: word.english, seen: 0, score: 0, lastSeen: now, gainDay: dayKey(now), gainToday: 0 };
}

/** The record with the fading it has had so far taken off, ready for a change. */
function settled(w: WordRecord, now: number): WordRecord {
  const score = effectiveScore(w, now);
  return score === w.score ? w : { ...w, score };
}

function put(p: Progress, word: { french: string; english: string }, now: number, change: (w: WordRecord) => WordRecord): Progress {
  const key = keyOfWord(word);
  const next = change(settled(p.words[key] ?? fresh(word, now), now));
  return { ...p, words: { ...p.words, [key]: next } };
}

/** Words shown while watching, with how many times each, since the last report. */
export interface ShownWord {
  french: string;
  english: string;
  n: number;
}

export function applySeen(p: Progress, shown: ShownWord[], now: number): Progress {
  if (shown.length === 0) return p;
  const today = dayKey(now);
  const words = { ...p.words };
  for (const s of shown) {
    const key = keyOfWord(s);
    let w = settled(words[key] ?? fresh(s, now), now);
    const gainToday = w.gainDay === today ? w.gainToday : 0;
    // Each showing is worth a little, up to the day's limit.
    const gain = Math.max(0, Math.min(SEEN_GAIN * s.n, SEEN_DAY_CAP - gainToday));
    w = { ...w, seen: w.seen + s.n, score: clamp(w.score + gain), lastSeen: now, gainDay: today, gainToday: gainToday + gain };
    words[key] = w;
  }
  return capWords({ ...p, words }, now);
}

/** They hovered a word to look it up: they didn't know it, so it weakens. It still counts as seen. */
export function applyHover(p: Progress, word: { french: string; english: string }, now: number): Progress {
  return put(p, word, now, (w) => ({ ...w, seen: w.seen + 1, score: clamp(w.score - HOVER_LOSS), lastSeen: now }));
}

/** A quick check or a watering round: right strengthens, wrong weakens. */
export function applyCheck(p: Progress, word: { french: string; english: string }, correct: boolean, now: number): Progress {
  return put(p, word, now, (w) => ({ ...w, score: clamp(w.score + (correct ? CHECK_GAIN : -CHECK_LOSS)), lastSeen: now }));
}

/** Keeps at most MAX_WORDS, dropping the weakest and longest unseen first, and never a saved word. */
export function capWords(p: Progress, now: number): Progress {
  const keys = Object.keys(p.words);
  if (keys.length <= MAX_WORDS) return p;
  const saved = new Set(p.saved.map(keyOfWord));
  const droppable = keys.filter((k) => !saved.has(k)).sort((a, b) => effectiveScore(p.words[a]!, now) - effectiveScore(p.words[b]!, now) || p.words[a]!.lastSeen - p.words[b]!.lastSeen);
  const drop = new Set(droppable.slice(0, keys.length - MAX_WORDS));
  return { ...p, words: Object.fromEntries(keys.filter((k) => !drop.has(k)).map((k) => [k, p.words[k]!])) };
}

export interface WordRow {
  french: string;
  english: string;
  seen: number;
  strength: Strength;
  saved: boolean;
}

/**
 * The rows of the list, weakest first, and the newest first among equals. "All seen" is every word met; "saved" is
 * the ones starred from the hover card (a saved word with no record yet still appears, as just met).
 */
export function wordRows(p: Progress, tab: 'seen' | 'saved', now: number): WordRow[] {
  const savedKeys = new Set(p.saved.map(keyOfWord));
  const rows = new Map<string, WordRow & { lastSeen: number }>();
  for (const [key, w] of Object.entries(p.words)) {
    rows.set(key, { french: w.french, english: w.english, seen: w.seen, strength: strengthOf(w, now), saved: savedKeys.has(key), lastSeen: w.lastSeen });
  }
  for (const s of p.saved) {
    const key = keyOfWord(s);
    if (!rows.has(key)) rows.set(key, { french: s.french, english: s.english, seen: 1, strength: 1, saved: true, lastSeen: s.savedAt });
  }
  return [...rows.values()]
    .filter((r) => tab === 'seen' || r.saved)
    .sort((a, b) => a.strength - b.strength || b.lastSeen - a.lastSeen || a.french.localeCompare(b.french))
    .map(({ lastSeen: _lastSeen, ...row }) => row);
}

/** How many words are in each tab, for "All seen · 1,284" and "Saved · 48". */
export function wordCounts(p: Progress): { seen: number; saved: number } {
  const savedKeys = new Set(p.saved.map(keyOfWord));
  const all = new Set([...Object.keys(p.words), ...savedKeys]);
  return { seen: all.size, saved: savedKeys.size };
}

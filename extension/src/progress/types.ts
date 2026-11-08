// The learner's progress record, kept under one storage key and written only by the background script.
import type { Language } from '../languages';
import type { ServiceId } from '../platforms/types';
import type { LevelRecord, Milestones } from './milestones';
import type { AccessoryId, Slot, Wearing } from '../ui/Mascot';

export type { AccessoryId, Slot, Wearing };

export interface Onboarding {
  language: Language;
  /** The option picked on the level card: none, few, basic or shows. */
  levelId: string;
  /** Where in the 600-hour course they start (see src/engine). */
  startHour: number;
  /** Daily goal in minutes: 10, 20, 30 or 45. */
  goalMin: number;
  nudge: boolean;
  /** The streaming services they watch on. */
  services: ServiceId[];
  /** How many cards they have finished: 0 to 7 (hook, language, services, level, goal, path, sign-up). */
  step: number;
  done: boolean;
}

export interface SavedWord {
  french: string;
  english: string;
  savedAt: number;
  /** When the word was last watered (reviewed), or null if never. */
  lastReviewed: number | null;
}

/** A word the learner has met, and how well they know it. See words.ts. Only the word and its meaning are kept. */
export interface WordRecord {
  french: string;
  english: string;
  /** How many times it has been shown. */
  seen: number;
  /** Rises when seen without a look-up or got right, falls on a look-up or a miss. Strength comes from it. */
  score: number;
  /** When it was last shown (ms), for fading. */
  lastSeen: number;
  /** What showings have added today, so ten in one episode count for no more than a day's worth. */
  gainDay: string;
  gainToday: number;
}

export type QuestId = 'goal' | 'save' | 'check';

export interface Quest {
  id: QuestId;
  /** Minutes for the goal quest, otherwise a count. */
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface Challenge {
  /** "YYYY-MM". */
  month: string;
  /** The accessory won, or gems if nothing is left to win when the month starts. */
  prize: AccessoryId | 'gems';
  /** Seconds watched this month. */
  secs: number;
  claimed: boolean;
}

export interface Progress {
  version: 1;
  installedAt: number;
  onboarding: Onboarding | null;
  gems: number;
  /** Shared by every language. `freezes` are saved days: one covers a missed day (missing means none). */
  streak: { count: number; lastDay: string | null; freezes?: number };
  /** Seconds of activity per local day, kept for about two months. */
  secsByDay: Record<string, number>;
  /** All seconds of French captions watched, ever. */
  totalSecs: number;
  /** Where they stopped last, like "/watch/123", for the Resume button. Kept on this device only. */
  lastWatch: string | null;
  /** How many words were known (shown 25 times) at the end of each day, kept for about two months. */
  knownByDay: Record<string, number>;
  /** French units shown each day, and how many of them were already known. */
  understoodByDay: Record<string, { shown: number; known: number }>;
  saved: SavedWord[];
  /** Each level reached: the day, and the goal and quick-check stars (see milestones.ts). */
  levels: Record<string, LevelRecord>;
  /** Celebrations waiting for the popup to open, and the one-time ones already given. */
  milestones: Milestones;
  /** Every word met while watching, keyed by the word and its meaning. */
  words: Record<string, WordRecord>;
  quests: { day: string; items: Quest[] };
  challenge: Challenge;
  owned: AccessoryId[];
  wearing: Wearing;
  /** Languages tapped on the language card that aren't available yet, so demand can be seen. */
  waitlist: string[];
  seen: { howItWorks: boolean };
}

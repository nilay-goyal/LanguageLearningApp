// The learner's progress record, kept under one storage key and written only by the background script.
import type { AccessoryId, Slot, Wearing } from '../ui/Mascot';

export type { AccessoryId, Slot, Wearing };

export interface Onboarding {
  language: 'fr';
  /** The option picked on the level card: none, few, basic or shows. */
  levelId: string;
  /** Where in the 600-hour course they start (see src/engine). */
  startHour: number;
  /** Daily goal in minutes: 10, 20, 30 or 45. */
  goalMin: number;
  nudge: boolean;
  done: boolean;
}

export interface SavedWord {
  french: string;
  english: string;
  savedAt: number;
  /** When the word was last watered (reviewed), or null if never. */
  lastReviewed: number | null;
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
  xp: number;
  gems: number;
  streak: { count: number; lastDay: string | null };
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
  quests: { day: string; items: Quest[] };
  challenge: Challenge;
  owned: AccessoryId[];
  wearing: Wearing;
  /** Languages tapped on the language card that aren't available yet, so demand can be seen. */
  waitlist: string[];
  seen: { howItWorks: boolean };
}

// Every change to the progress record is one of these actions. Pages and the Netflix tab send them to the
// background script, which applies them one at a time, so two updates can never overwrite each other.
import {
  addWatch,
  claimChallenge,
  claimQuest,
  completeWatering,
  markHowItWorksSeen,
  recordCheck,
  registerInterest,
  saveWord,
  setOnboarding,
  tapItem,
  type WatchExtra,
  wordKey,
} from './progress';
import type { AccessoryId, Onboarding, Progress, QuestId } from './types';

export type Action =
  | ({ type: 'watch'; secs: number } & WatchExtra)
  | { type: 'save'; french: string; english: string }
  | { type: 'check'; correct: boolean }
  | { type: 'claimQuest'; id: QuestId }
  | { type: 'claimChallenge' }
  | { type: 'tapItem'; id: AccessoryId }
  | { type: 'water'; results: { french: string; english: string; gotIt: boolean }[] }
  | { type: 'onboarding'; answers: Partial<Onboarding> }
  | { type: 'interest'; language: string }
  | { type: 'seenHowItWorks' };

/** What an action tells the page that sent it. */
export interface ActionResult {
  /** A short line to show, such as "Looking good!". */
  message?: string;
  /** Gems paid by a claim. */
  gems?: number;
  /** The accessory won from the monthly challenge, or "gems". */
  prize?: AccessoryId | 'gems';
  /** False when saving a word that was already saved. */
  added?: boolean;
}

export function applyAction(p: Progress, action: Action, now: number): { progress: Progress; result: ActionResult } {
  switch (action.type) {
    case 'watch': {
      const { type: _type, secs, ...extra } = action;
      return { progress: addWatch(p, secs, now, extra), result: {} };
    }
    case 'save': {
      const saved = saveWord(p, action, now);
      return { progress: saved.progress, result: { added: saved.added } };
    }
    case 'check':
      return { progress: recordCheck(p, action.correct, now), result: {} };
    case 'claimQuest': {
      const claim = claimQuest(p, action.id, now);
      return { progress: claim.progress, result: { gems: claim.claimed } };
    }
    case 'claimChallenge': {
      const claim = claimChallenge(p, now);
      return { progress: claim.progress, result: { gems: claim.gems, ...(claim.prize ? { prize: claim.prize } : {}) } };
    }
    case 'tapItem': {
      const tap = tapItem(p, action.id, now);
      return { progress: tap.progress, result: { message: tap.message } };
    }
    case 'water': {
      // The page sends back what it showed; match each to the saved word it came from.
      const byKey = new Map(p.saved.map((w) => [wordKey(w), w] as const));
      const results = action.results.flatMap((r) => {
        const word = byKey.get(wordKey(r));
        return word ? [{ word, gotIt: r.gotIt }] : [];
      });
      return { progress: completeWatering(p, results, now), result: {} };
    }
    case 'onboarding':
      return { progress: setOnboarding(p, action.answers, now), result: {} };
    case 'interest':
      return { progress: registerInterest(p, action.language), result: {} };
    case 'seenHowItWorks':
      return { progress: markHowItWorksSeen(p), result: {} };
  }
}

/** Anything a page could send is checked before it touches the record. */
export function isAction(value: unknown): value is Action {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  const text = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 200;
  switch (a.type) {
    case 'watch': {
      const count = (v: unknown) => v === undefined || (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100_000);
      return (
        typeof a.secs === 'number' && Number.isFinite(a.secs) && a.secs > 0 && a.secs <= 3600 &&
        (a.path === undefined || (typeof a.path === 'string' && /^\/watch\/\d{1,12}$/.test(a.path))) &&
        count(a.shown) && count(a.known) && count(a.knownWords)
      );
    }
    case 'save':
      return text(a.french) && text(a.english);
    case 'check':
      return typeof a.correct === 'boolean';
    case 'claimQuest':
      return a.id === 'goal' || a.id === 'save' || a.id === 'check';
    case 'claimChallenge':
    case 'seenHowItWorks':
      return true;
    case 'tapItem':
      return ['beret', 'sunglasses', 'partyHat', 'scarf', 'crown', 'headphones'].includes(a.id as string);
    case 'water':
      return Array.isArray(a.results) && a.results.length <= 10 && a.results.every((r) => r && text(r.french) && text(r.english) && typeof r.gotIt === 'boolean');
    case 'onboarding': {
      const answers = a.answers as Record<string, unknown> | undefined;
      return !!answers && typeof answers === 'object' && Object.keys(answers).every((k) => ['language', 'levelId', 'startHour', 'goalMin', 'nudge', 'done'].includes(k));
    }
    case 'interest':
      return typeof a.language === 'string' && /^[a-z]{2,3}$/.test(a.language);
    default:
      return false;
  }
}

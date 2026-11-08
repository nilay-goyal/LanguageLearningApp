// A learner like the one in the design, for the developer panel's "Demo progress" button: level 14 Bud, a 12 day
// streak, 14 of 20 minutes today, 342 words known, 320 gems, nine saved words (three wilting), and a challenge
// part-way. It lets every screen be seen filled in without watching for hours. Development builds only.
import { dayKey } from './dates';
import { newProgress } from './progress';
import type { Language } from '../languages';
import type { Progress } from './types';
import { keyOfWord } from './words';

const DAY = 24 * 3600 * 1000;

// [word, English, days since last watered]. Anything over three days is wilting.
const WORDS: Record<Language, [string, string, number][]> = {
  fr: [
    ['la plage', 'the beach', 1],
    ['raté', 'missed', 6],
    ["d'accord", 'okay', 0],
    ['bouffer', 'to eat (slang)', 5],
    ['la gare', 'station', 1],
    ['tout de suite', 'right away', 0],
    ['le boulot', 'work, job', 2],
    ['génial', 'brilliant', 1],
    ['un truc', 'a thing', 7],
  ],
  es: [
    ['la playa', 'the beach', 1],
    ['perdimos', 'we missed', 6],
    ['de acuerdo', 'okay', 0],
    ['comer', 'to eat', 5],
    ['la estación', 'station', 1],
    ['ahora mismo', 'right now', 0],
    ['el trabajo', 'work, job', 2],
    ['genial', 'brilliant', 1],
    ['una cosa', 'a thing', 7],
  ],
};

// A few more words that were seen but not saved.
const EXTRA: Record<Language, [string, string][]> = {
  fr: [['la rue', 'the street'], ['bien sûr', 'of course'], ['peut-être', 'maybe'], ['le café', 'the coffee'], ['toujours', 'always'], ['quelqu\'un', 'someone']],
  es: [['la calle', 'the street'], ['claro', 'of course'], ['quizás', 'maybe'], ['el café', 'the coffee'], ['siempre', 'always'], ['alguien', 'someone']],
};

export function demoProgress(now: number, language: Language = 'fr'): Progress {
  const today = dayKey(now);
  const base = newProgress(now);
  const words = WORDS[language];
  return {
    ...base,
    onboarding: { language, levelId: 'few', startHour: 30, goalMin: 20, nudge: true, services: ['netflix', 'prime'], step: 6, done: true },
    gems: 320,
    streak: { count: 12, lastDay: today },
    secsByDay: { [today]: 14 * 60 },
    // Level 11 with 20 minutes into it, as on the Journey screen: 40 minutes to level 12.
    totalSecs: 7 * 3600 + 20 * 60,
    lastWatch: null,
    knownByDay: { [dayKey(now - 9 * DAY)]: 324, [today]: 342 },
    understoodByDay: { [today]: { shown: 100, known: 41 }, [dayKey(now - 8 * DAY)]: { shown: 100, known: 35 } },
    // Every word met: the saved ones with a spread of strengths, plus a few that were only seen.
    words: Object.fromEntries(
      [...words.map(([french, english, daysAgo], i) => ({ french, english, seen: 3 + i * 4, score: [0.5, 0.8, 2, 4, 5, 7, 1.5, 6, 0.2][i % 9]!, daysAgo: Number(daysAgo) })), ...EXTRA[language].map(([french, english], i) => ({ french, english, seen: 2 + i * 3, score: [0.3, 1.5, 3.5, 6.5][i % 4]!, daysAgo: i }))].map((w) => [
        keyOfWord(w),
        { french: w.french, english: w.english, seen: w.seen, score: w.score, lastSeen: now - w.daysAgo * DAY, gainDay: today, gainToday: 0 },
      ]),
    ),
    saved: words.map(([french, english, daysAgo]) => ({
      french,
      english,
      savedAt: now - (daysAgo + 1) * DAY,
      lastReviewed: daysAgo > 3 ? now - daysAgo * DAY : now - 0.5 * DAY,
    })),
    quests: {
      day: today,
      items: [
        { id: 'goal', target: 20, progress: 14, reward: 10, claimed: false },
        { id: 'save', target: 5, progress: 5, reward: 5, claimed: false },
        { id: 'check', target: 3, progress: 1, reward: 15, claimed: false },
      ],
    },
    challenge: { ...base.challenge, secs: 9 * 3600 },
    seen: { howItWorks: true },
  };
}

// A learner like the one in the design, for the developer panel's "Demo progress" button: level 14 Bud, a 12 day
// streak, 14 of 20 minutes today, 342 words known, 320 gems, nine saved words (three wilting), and a challenge
// part-way. It lets every screen be seen filled in without watching for hours. Development builds only.
import { dayKey } from './dates';
import { xpAtLevel } from './levels';
import { newProgress } from './progress';
import type { Progress } from './types';

const DAY = 24 * 3600 * 1000;

export function demoProgress(now: number): Progress {
  const today = dayKey(now);
  const base = newProgress(now);
  // [French, English, days since last watered]. Anything over three days is wilting.
  const words: [string, string, number][] = [
    ['la plage', 'the beach', 1],
    ['raté', 'missed', 6],
    ["d'accord", 'okay', 0],
    ['bouffer', 'to eat (slang)', 5],
    ['la gare', 'station', 1],
    ['tout de suite', 'right away', 0],
    ['le boulot', 'work, job', 2],
    ['génial', 'brilliant', 1],
    ['un truc', 'a thing', 7],
  ];
  return {
    ...base,
    onboarding: { language: 'fr', levelId: 'few', startHour: 30, goalMin: 20, nudge: true, done: true },
    xp: xpAtLevel(14) + 340,
    gems: 320,
    streak: { count: 12, lastDay: today },
    secsByDay: { [today]: 14 * 60 },
    totalSecs: 18 * 3600,
    lastWatch: null,
    knownByDay: { [dayKey(now - 9 * DAY)]: 324, [today]: 342 },
    understoodByDay: { [today]: { shown: 100, known: 41 }, [dayKey(now - 8 * DAY)]: { shown: 100, known: 35 } },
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

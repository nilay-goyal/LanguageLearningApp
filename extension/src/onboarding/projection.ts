// The estimate on the "Your path" card: how much of an episode a learner will follow by a date, from their
// starting level and daily goal. It is shown as an estimate and is not measured.
//
// PLACEHOLDER CURVE: the share followed at a given S6r hour is a simple S-shaped curve chosen so that the
// default answers (a few words, 20 minutes a day) give about 40% by mid-February, as in the design, and so it
// never claims more than 90%. It is not taken from the research documents. Replace `understandingAtHour`
// with a figure from the research before presenting this as more than a rough guide.

/** The most the estimate ever claims. */
export const MAX_UNDERSTANDING = 0.9;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

/** How far ahead the card looks. */
export const PROJECTION_DAYS = 100;

/** Share of an episode followed without help at a point in the 600-hour course, from 0 to 1. */
export function understandingAtHour(hour: number): number {
  return MAX_UNDERSTANDING / (1 + Math.exp(-(hour - 68) / 20));
}

const DAY_MS = 24 * 3600 * 1000;
const inDays = (now: number, days: number) => new Date(now + days * DAY_MS);

export interface Projection {
  /** Percent now (to the nearest 1) and by the end date (to the nearest 5, since it is "about"). */
  todayPct: number;
  endPct: number;
  /** "mid-February". */
  endLabel: string;
  /** Half way there: percent (to the nearest 5) and the month it falls in. */
  midPct: number;
  midLabel: string;
  /** The month the end date falls in, "February". */
  endMonth: string;
  /** Month names under the two dots on the chart, "Dec" and "Jan". */
  tickLabels: [string, string];
}

export function project(startHour: number, goalMinutes: number, now: number): Projection {
  // A minute watched is about a minute of dialogue, and the course counts dialogue hours.
  const hoursGained = (goalMinutes / 60) * PROJECTION_DAYS;
  const end = inDays(now, PROJECTION_DAYS);
  const part = end.getDate() <= 10 ? 'early' : end.getDate() <= 20 ? 'mid' : 'late';
  return {
    todayPct: Math.round(understandingAtHour(startHour) * 100),
    endPct: Math.round((understandingAtHour(startHour + hoursGained) * 100) / 5) * 5,
    endLabel: `${part}-${MONTHS[end.getMonth()]}`,
    midPct: Math.round((understandingAtHour(startHour + hoursGained / 2) * 100) / 5) * 5,
    midLabel: MONTHS[inDays(now, PROJECTION_DAYS / 2).getMonth()]!,
    endMonth: MONTHS[end.getMonth()]!,
    tickLabels: [MONTHS_SHORT[inDays(now, 35).getMonth()]!, MONTHS_SHORT[inDays(now, 65).getMonth()]!],
  };
}

/** The hour of the 600-hour course each level card starts at. */
export const LEVEL_START_HOURS: Record<string, number> = { none: 0, few: 30, basic: 80, shows: 200 };

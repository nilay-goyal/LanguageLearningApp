// Local-date helpers. A "day" is the learner's own calendar day, so streaks and daily quests turn over
// at their midnight. Keys are plain "YYYY-MM-DD" strings, which sort and compare correctly.

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM" for the learner's local month. */
export const monthKey = (time: number): string => dayKey(time).slice(0, 7);

/** The day key n days from another. Works from noon so a daylight-saving change can't skip or repeat a day. */
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y!, m! - 1, d! + n, 12).getTime());
}

/** Whole days from one day key to another (negative if it is earlier). */
export function daysBetween(from: string, to: string): number {
  const at = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y!, m! - 1, d!);
  };
  return Math.round((at(to) - at(from)) / 86_400_000);
}

/** Whole hours until the learner's next midnight, at least 1: "New ones in 9 h". */
export function hoursUntilReset(now: number): number {
  const d = new Date(now);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  return Math.max(1, Math.ceil((next - now) / 3_600_000));
}

/** Whole months from one "YYYY-MM" to another (negative if it is earlier). */
export function monthsBetween(from: string, to: string): number {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  return (ty! - fy!) * 12 + (tm! - fm!);
}

/** Days left in the local month after today, for "24 days left". */
export function daysLeftInMonth(now: number): number {
  const d = new Date(now);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return last - d.getDate();
}

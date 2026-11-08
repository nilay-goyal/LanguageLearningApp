import { describe, expect, it } from 'vitest';
import { LEVEL_START_HOURS, project, understandingAtHour } from './projection';

const NOV6 = new Date(2026, 10, 6, 12).getTime();

describe('projection', () => {
  it('reproduces the design for the default answers on 6 November', () => {
    const p = project(LEVEL_START_HOURS.few!, 20, NOV6);
    expect(p.endPct).toBe(40);
    expect(p.endLabel).toBe('mid-February');
    expect(p.tickLabels).toEqual(['Dec', 'Jan']);
  });

  it('grows with the daily goal and never goes backwards', () => {
    const ends = [10, 20, 30, 45].map((m) => project(30, m, NOV6).endPct);
    expect([...ends].sort((a, b) => a - b)).toEqual(ends);
    expect(ends[3]).toBeGreaterThan(ends[0]!);
  });

  it('starts higher for a higher starting level', () => {
    const today = Object.values(LEVEL_START_HOURS).map((h) => project(h, 20, NOV6).todayPct);
    expect([...today].sort((a, b) => a - b)).toEqual(today);
  });

  it('never claims more than 90 percent, whatever the level or goal', () => {
    for (const h of [0, 30, 80, 200, 600, 5000]) {
      const u = understandingAtHour(h);
      expect(u).toBeGreaterThan(0);
      expect(u).toBeLessThanOrEqual(0.9);
    }
    for (const level of Object.values(LEVEL_START_HOURS)) {
      for (const minutes of [10, 20, 30, 45]) {
        const p = project(level, minutes, NOV6);
        expect(p.endPct).toBeLessThanOrEqual(90);
        expect(p.todayPct).toBeLessThanOrEqual(90);
      }
    }
  });

  it('words the end date as early, mid or late in the month', () => {
    // Pick "now" so that the end date, 100 days on, lands on a known day of February.
    const nowFor = (endDay: number) => new Date(2026, 1, endDay, 12).getTime() - 100 * 24 * 3600 * 1000;
    expect(project(30, 20, nowFor(5)).endLabel).toBe('early-February');
    expect(project(30, 20, nowFor(10)).endLabel).toBe('early-February');
    expect(project(30, 20, nowFor(15)).endLabel).toBe('mid-February');
    expect(project(30, 20, nowFor(20)).endLabel).toBe('mid-February');
    expect(project(30, 20, nowFor(25)).endLabel).toBe('late-February');
  });
});

describe('the middle point on the path card', () => {
  it('sits between today and the end, with the month it falls in', () => {
    const est = project(30, 20, new Date(2026, 10, 6, 12).getTime());
    expect(est.midPct).toBeGreaterThanOrEqual(est.todayPct);
    expect(est.midPct).toBeLessThanOrEqual(est.endPct);
    expect(est.midLabel).toBe('December');
    expect(est.endMonth).toBe('February');
  });
});

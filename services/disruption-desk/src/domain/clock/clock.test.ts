import { describe, expect, it } from 'vitest';
import { getUkClockTime, minutesBetween, toClock, toMinutes } from './clock';

describe('clock', () => {
  it('converts between clock times and minutes', () => {
    expect(toMinutes('14:38')).toBe(878);
    expect(toClock(878)).toBe('14:38');
  });

  it('wraps past midnight', () => {
    expect(toClock(24 * 60 + 5)).toBe('00:05');
    expect(toClock(-10)).toBe('23:50');
  });

  it.each([
    ['14:38', '14:52', 14],
    ['14:52', '14:38', -14],
    ['23:50', '00:10', 20],
    ['00:10', '23:50', -20],
  ])('from %s to %s is %s minutes', (from, to, expected) => {
    expect(minutesBetween(from, to)).toBe(expected);
  });

  it('formats a date as uk clock time', () => {
    expect(getUkClockTime(new Date('2026-07-01T13:05:00Z'))).toBe('14:05');
  });
});

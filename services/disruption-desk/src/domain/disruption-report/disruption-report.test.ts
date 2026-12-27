import { describe, expect, it } from 'vitest';
import { findFailedHeadcode, statesClockTime } from './disruption-report';

describe('statesClockTime', () => {
  it.each([
    ['Unit failure at Grantham at 11:00', true],
    ['Unit failure at Grantham at 9:05', true],
    ['Unit failure at Grantham, 1A05 stopped', false],
    ['Unit failure at Grantham at 25:00', false],
  ])('%s: %s', (report, expected) => {
    expect(statesClockTime(report)).toBe(expected);
  });
});

describe('findFailedHeadcode', () => {
  it('finds the one train named in a unit failure', () => {
    expect(
      findFailedHeadcode('1a05 has failed, 1A05 is stopped', 'unit-failure'),
    ).toBe('1A05');
  });

  it('does not guess when several trains, or none, are named', () => {
    expect(
      findFailedHeadcode('1A05 failed, 1E18 is behind it', 'unit-failure'),
    ).toBeUndefined();
    expect(
      findFailedHeadcode('A unit has failed', 'unit-failure'),
    ).toBeUndefined();
  });

  it('does not treat a train stopped by another incident as failed', () => {
    expect(
      findFailedHeadcode('Trespasser, 1A05 stopped', 'trespass'),
    ).toBeUndefined();
  });
});

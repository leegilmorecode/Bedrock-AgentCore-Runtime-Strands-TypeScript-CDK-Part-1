import { describe, expect, it } from 'vitest';
import { type FleetUnit, findAvailableUnits } from './fleet';

const units: FleetUnit[] = [
  {
    unit: '802 114',
    unitClass: '802',
    location: 'Doncaster Carr',
    locationCode: 'DON',
    state: 'stabled',
    availableInMinutes: 60,
  },
  {
    unit: '801 109',
    unitClass: '801',
    location: 'Peterborough sidings',
    locationCode: 'PBO',
    state: 'stabled',
    availableInMinutes: 20,
  },
  {
    unit: '158 856',
    unitClass: '158',
    location: 'Grantham',
    locationCode: 'GRA',
    state: 'maintenance',
    availableInMinutes: null,
  },
  {
    unit: '802 105',
    unitClass: '802',
    location: 'Heaton',
    locationCode: 'NCL',
    state: 'stabled',
    availableInMinutes: 25,
  },
];

describe('findAvailableUnits', () => {
  it('returns stabled units within reach, nearest first', () => {
    const result = findAvailableUnits({
      units,
      near: 'GRA',
      at: '14:38',
      maxDistanceMiles: 60,
      limit: 5,
    });

    expect(result.near).toBe('Grantham');
    expect(result.totalMatched).toBe(2);
    expect(result.units).toEqual([
      expect.objectContaining({
        unit: '801 109',
        distanceMiles: 29,
        freeToLeaveAt: '14:58',
      }),
      expect.objectContaining({
        unit: '802 114',
        distanceMiles: 51,
        freeToLeaveAt: '15:38',
      }),
    ]);
  });

  it('filters by unit class', () => {
    const result = findAvailableUnits({
      units,
      near: 'GRA',
      at: '14:38',
      unitClass: '802',
      maxDistanceMiles: 60,
      limit: 5,
    });

    expect(result.units.map(({ unit }) => unit)).toEqual(['802 114']);
  });

  it('never returns a unit in maintenance, however close', () => {
    const result = findAvailableUnits({
      units,
      near: 'GRA',
      at: '14:38',
      maxDistanceMiles: 1,
      limit: 5,
    });

    expect(result.units).toEqual([]);
  });
});

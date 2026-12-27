import { describe, expect, it } from 'vitest';
import { distanceMiles, findLocation, getSection } from './railway';

describe('findLocation', () => {
  it.each(['Grantham', 'grantham', 'GRA', ' gra '])(
    'resolves %s to Grantham',
    (value) => {
      expect(findLocation(value)?.code).toBe('GRA');
    },
  );

  it('returns undefined for an unknown location', () => {
    expect(findLocation('Crewe')).toBeUndefined();
  });
});

describe('getSection', () => {
  it('places Grantham on the ECML Peterborough to Doncaster section', () => {
    expect(getSection('GRA')).toEqual({
      route: 'ECML',
      from: 'Peterborough',
      to: 'Doncaster',
    });
  });
});

describe('distanceMiles', () => {
  it('is the same in both directions', () => {
    expect(distanceMiles('GRA', 'DON')).toBe(51);
    expect(distanceMiles('DON', 'GRA')).toBe(51);
  });
});

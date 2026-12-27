import { describe, expect, it } from 'vitest';
import {
  classifyService,
  expandPatterns,
  findAffectedServices,
  locateService,
  type ServicePattern,
} from './timetable';

const patterns: ServicePattern[] = [
  {
    headcodePrefix: '1A',
    firstSeq: 1,
    seqStep: 2,
    direction: 'up',
    firstStart: '12:00',
    lastStart: '13:00',
    everyMinutes: 60,
    calls: { EDB: 0, GRA: 172, KGX: 250 },
  },
  {
    headcodePrefix: '1S',
    firstSeq: 2,
    seqStep: 2,
    direction: 'down',
    firstStart: '14:00',
    lastStart: '14:00',
    everyMinutes: 60,
    calls: { KGX: 0, GRA: 66, NCL: 190 },
  },
];

describe('expandPatterns', () => {
  it('creates a service per start time with headcodes and calling times', () => {
    const services = expandPatterns(patterns);

    expect(services.map(({ headcode }) => headcode)).toEqual([
      '1A01',
      '1A03',
      '1S02',
    ]);
    expect(services[0]).toMatchObject({
      origin: 'EDB',
      destination: 'KGX',
      calls: { GRA: '14:52' },
    });
  });
});

describe('classifyService', () => {
  it.each([
    ['up', 'up', 10, 'BLOCKED'],
    ['up', 'up', 45, 'DELAYED'],
    ['down', 'up', 10, 'AT_RISK'],
    ['down', 'up', 45, 'ON_TIME'],
    ['down', 'both', 10, 'BLOCKED'],
    ['up', 'both', 0, 'BLOCKED'],
    ['up', 'both', -4, 'ON_TIME'],
  ] as const)(
    'a %s service with the %s line blocked, due in %s minutes, is %s',
    (direction, line, minutes, expected) => {
      expect(classifyService(direction, line, minutes)).toBe(expected);
    },
  );
});

describe('locateService', () => {
  // leaves leeds at 10:15
  const [service] = expandPatterns([
    {
      headcodePrefix: '1E',
      firstSeq: 18,
      seqStep: 2,
      direction: 'up',
      firstStart: '10:15',
      lastStart: '10:15',
      everyMinutes: 60,
      calls: { LDS: 0, DON: 32, RET: 46, NNG: 60, BKJ: 68, GRA: 72, KGX: 140 },
    },
  ]);

  it('holds at the last station before the disruption it has not left', () => {
    expect(locateService(service, 'GRA', '11:00')).toEqual({
      lastStation: { station: 'Doncaster', time: '10:47' },
      nextStation: { station: 'Retford', time: '11:01' },
      hold: 'at Newark North Gate (due 11:15)',
    });
  });

  it('holds on the approach once it has left the last station before it', () => {
    expect(locateService(service, 'GRA', '11:20')).toEqual({
      lastStation: { station: 'Newark North Gate', time: '11:15' },
      nextStation: { station: 'Grantham', time: '11:27' },
      hold: 'on the approach to Grantham',
    });
  });

  it('never holds at a station beyond a disruption at a junction', () => {
    expect(locateService(service, 'BKJ', '11:20')).toMatchObject({
      nextStation: { station: 'Grantham' },
      hold: 'on the approach to Barkston Junction',
    });
  });

  it('has no last station before it starts', () => {
    expect(locateService(service, 'DON', '10:10')).toEqual({
      lastStation: null,
      nextStation: { station: 'Leeds', time: '10:15' },
      hold: 'at Leeds (due 10:15)',
    });
  });

  it('needs no hold once it has passed the disruption', () => {
    expect(locateService(service, 'DON', '10:50').hold).toBeNull();
  });

  it('holds a service that starts at the disruption where it is', () => {
    expect(locateService(service, 'LDS', '10:10').hold).toBe('at Leeds');
  });
});

describe('findAffectedServices', () => {
  const services = expandPatterns(patterns);

  it('returns services due at the location, ranked and bounded', () => {
    const result = findAffectedServices({
      services,
      locationCode: 'GRA',
      line: 'up',
      reportedAt: '14:38',
      limit: 2,
    });

    expect(result.section).toEqual({
      route: 'ECML',
      from: 'Peterborough',
      to: 'Doncaster',
    });
    expect(result.totalMatched).toBe(3);
    expect(result.services).toEqual([
      expect.objectContaining({ headcode: '1A01', status: 'BLOCKED' }),
      expect.objectContaining({ headcode: '1A03', status: 'DELAYED' }),
    ]);
  });

  it('marks the failed train as blocked, with no position', () => {
    const result = findAffectedServices({
      services,
      locationCode: 'GRA',
      line: 'up',
      reportedAt: '14:38',
      failedHeadcode: '1A03',
      limit: 2,
    });

    const failed = result.services.find(({ headcode }) => headcode === '1A03');
    expect(failed).toMatchObject({ status: 'BLOCKED', failed: true });
    expect(failed).not.toHaveProperty('hold');
  });

  it('returns nothing when no service calls at the location', () => {
    const result = findAffectedServices({
      services,
      locationCode: 'NOT',
      line: 'up',
      reportedAt: '14:38',
      limit: 5,
    });

    expect(result.totalMatched).toBe(0);
    expect(result.services).toEqual([]);
  });
});

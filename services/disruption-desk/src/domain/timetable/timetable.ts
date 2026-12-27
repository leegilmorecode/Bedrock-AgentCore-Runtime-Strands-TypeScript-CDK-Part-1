import { minutesBetween, toClock, toMinutes } from '@domain/clock';
import {
  type AffectedService,
  type AffectedServicesResult,
  type Direction,
  getLocation,
  getSection,
  type Line,
  type LocationCode,
  type ServiceStatus,
  type StationCall,
} from '@gilmore-rail/shared-domain';

export interface ServicePattern {
  headcodePrefix: string;
  firstSeq: number;
  seqStep: number;
  direction: Direction;
  firstStart: string;
  lastStart: string;
  everyMinutes: number;
  calls: Partial<Record<LocationCode, number>>;
}

export interface ScheduledService {
  headcode: string;
  origin: LocationCode;
  destination: LocationCode;
  direction: Direction;
  calls: Partial<Record<LocationCode, string>>;
}

const BLOCKED_WITHIN_MINUTES = 30;
const WINDOW_BEFORE_MINUTES = 10;
const WINDOW_AFTER_MINUTES = 90;

export function expandPatterns(patterns: ServicePattern[]): ScheduledService[] {
  return patterns.flatMap((pattern) => {
    const stops = Object.entries(pattern.calls) as [LocationCode, number][];
    const ordered = [...stops].sort(([, a], [, b]) => a - b);
    const origin = ordered[0][0];
    const destination = ordered[ordered.length - 1][0];

    const starts: number[] = [];
    for (
      let start = toMinutes(pattern.firstStart);
      start <= toMinutes(pattern.lastStart);
      start += pattern.everyMinutes
    ) {
      starts.push(start);
    }

    return starts.map((start, i) => ({
      headcode: `${pattern.headcodePrefix}${String((pattern.firstSeq + i * pattern.seqStep) % 100).padStart(2, '0')}`,
      origin,
      destination,
      direction: pattern.direction,
      calls: Object.fromEntries(
        stops.map(([code, offset]) => [code, toClock(start + offset)]),
      ),
    }));
  });
}

export function classifyService(
  direction: Direction,
  line: Line,
  minutesUntilDue: number,
): ServiceStatus {
  // already past the disruption when it was reported
  if (minutesUntilDue < 0) return 'ON_TIME';

  const imminent = minutesUntilDue <= BLOCKED_WITHIN_MINUTES;
  if (line === 'both' || line === direction) {
    return imminent ? 'BLOCKED' : 'DELAYED';
  }
  return imminent ? 'AT_RISK' : 'ON_TIME';
}

// where the timetable puts a service at a given time, and where it can still be held before the
// disruption, spelled out so the model has nothing to work out. junctions are left out, as a train cannot be held at a platform there
export function locateService(
  service: ScheduledService,
  locationCode: LocationCode,
  at: string,
): Pick<AffectedService, 'lastStation' | 'nextStation' | 'hold'> {
  const calls = (Object.entries(service.calls) as [LocationCode, string][])
    .map(([code, time]) => ({
      code,
      time,
      minutesAway: minutesBetween(at, time),
    }))
    .sort((a, b) => a.minutesAway - b.minutesAway);
  const disruptionIndex = calls.findIndex(({ code }) => code === locationCode);

  const isStation = ({ code }: { code: LocationCode }) =>
    getLocation(code).kind === 'station';
  const toStationCall = (
    call: { code: LocationCode; time: string } | undefined,
  ): StationCall | null =>
    call ? { station: getLocation(call.code).name, time: call.time } : null;

  const stations = calls.filter(isStation);
  const holdStation = toStationCall(
    calls
      .slice(0, Math.max(disruptionIndex, 0))
      .filter(isStation)
      .findLast(({ minutesAway }) => minutesAway >= 0),
  );

  const describeHold = (): string | null => {
    if (holdStation)
      return `at ${holdStation.station} (due ${holdStation.time})`;
    // it has already passed the disruption, so there is nothing to hold
    if (disruptionIndex < 0 || calls[disruptionIndex].minutesAway < 0) {
      return null;
    }
    const { name } = getLocation(locationCode);
    return disruptionIndex === 0 ? `at ${name}` : `on the approach to ${name}`;
  };

  return {
    lastStation: toStationCall(
      stations.findLast(({ minutesAway }) => minutesAway < 0),
    ),
    nextStation: toStationCall(
      stations.find(({ minutesAway }) => minutesAway >= 0),
    ),
    hold: describeHold(),
  };
}

const statusRank: Record<ServiceStatus, number> = {
  BLOCKED: 0,
  DELAYED: 1,
  AT_RISK: 2,
  ON_TIME: 3,
};

export function findAffectedServices({
  services,
  locationCode,
  line,
  reportedAt,
  failedHeadcode,
  limit,
}: {
  services: ScheduledService[];
  locationCode: LocationCode;
  line: Line;
  reportedAt: string;
  failedHeadcode?: string;
  limit: number;
}): AffectedServicesResult {
  const matched = services
    .flatMap((service) => {
      const due = service.calls[locationCode];
      if (!due) return [];

      const minutesUntilDue = minutesBetween(reportedAt, due);
      const failed = service.headcode === failedHeadcode;
      if (
        !failed &&
        (minutesUntilDue < -WINDOW_BEFORE_MINUTES ||
          minutesUntilDue > WINDOW_AFTER_MINUTES)
      ) {
        return [];
      }

      const affected: AffectedService = {
        headcode: service.headcode,
        origin: getLocation(service.origin).name,
        destination: getLocation(service.destination).name,
        due,
        direction: service.direction,
        ...(failed
          ? { status: 'BLOCKED', failed }
          : {
              status: classifyService(service.direction, line, minutesUntilDue),
              ...locateService(service, locationCode, reportedAt),
            }),
      };
      return [{ affected, minutesUntilDue }];
    })
    .sort(
      (a, b) =>
        Number(b.affected.failed ?? false) -
          Number(a.affected.failed ?? false) ||
        statusRank[a.affected.status] - statusRank[b.affected.status] ||
        a.minutesUntilDue - b.minutesUntilDue,
    );

  return {
    section: getSection(locationCode),
    totalMatched: matched.length,
    services: matched
      .slice(0, limit)
      .map(({ affected }) => affected)
      .sort((a, b) => minutesBetween(b.due, a.due)),
  };
}

import { toClock, toMinutes } from '@domain/clock';
import {
  type AvailableUnitsResult,
  distanceMiles,
  getLocation,
  type LocationCode,
} from '@gilmore-rail/shared-domain';

export const unitClasses = ['800', '801', '802', '158', '170'] as const;
export type UnitClass = (typeof unitClasses)[number];

export interface FleetUnit {
  unit: string;
  unitClass: UnitClass;
  location: string;
  locationCode: LocationCode;
  state: 'stabled' | 'in-service' | 'maintenance';
  availableInMinutes: number | null;
}

export function findAvailableUnits({
  units,
  near,
  at,
  unitClass,
  maxDistanceMiles,
  limit,
}: {
  units: FleetUnit[];
  near: LocationCode;
  at: string;
  unitClass?: UnitClass;
  maxDistanceMiles: number;
  limit: number;
}): AvailableUnitsResult {
  const matched = units
    .filter(
      (unit) =>
        unit.state === 'stabled' &&
        unit.availableInMinutes !== null &&
        (!unitClass || unit.unitClass === unitClass),
    )
    .map((unit) => ({
      unit: unit.unit,
      unitClass: unit.unitClass,
      location: unit.location,
      locationCode: unit.locationCode,
      distanceMiles: distanceMiles(near, unit.locationCode),
      availableInMinutes: unit.availableInMinutes ?? 0,
    }))
    .filter((unit) => unit.distanceMiles <= maxDistanceMiles)
    .sort(
      (a, b) =>
        a.distanceMiles - b.distanceMiles ||
        a.availableInMinutes - b.availableInMinutes,
    );

  return {
    near: getLocation(near).name,
    totalMatched: matched.length,
    units: matched.slice(0, limit).map(({ availableInMinutes, ...unit }) => ({
      ...unit,
      freeToLeaveAt: toClock(toMinutes(at) + availableInMinutes),
    })),
  };
}

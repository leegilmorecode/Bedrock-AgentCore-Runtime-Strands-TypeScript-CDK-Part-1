import { getFleetUnits } from '@adapters/secondary/seeded-fleet-adapter';
import { findAvailableUnits, type UnitClass } from '@domain/fleet';
import type { AvailableUnitsResult } from '@gilmore-rail/shared-domain';
import { getLogger, requireLocation } from '@shared';

export async function findAvailableUnitsUseCase({
  near,
  at,
  unitClass,
  maxDistanceMiles,
  limit,
}: {
  near: string;
  at: string;
  unitClass?: UnitClass;
  maxDistanceMiles: number;
  limit: number;
}): Promise<AvailableUnitsResult> {
  const nearCode = requireLocation(near);

  const result = findAvailableUnits({
    units: await getFleetUnits(),
    near: nearCode,
    at,
    unitClass,
    maxDistanceMiles,
    limit,
  });

  getLogger().info(
    { nearCode, unitClass, totalMatched: result.totalMatched },
    'available units found',
  );

  return result;
}

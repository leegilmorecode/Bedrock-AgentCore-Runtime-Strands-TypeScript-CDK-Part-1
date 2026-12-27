import { getScheduledServices } from '@adapters/secondary/seeded-timetable-adapter';
import { findAffectedServices } from '@domain/timetable';
import type { AffectedServicesResult, Line } from '@gilmore-rail/shared-domain';
import { getLogger, requireLocation } from '@shared';

export async function findAffectedServicesUseCase({
  location,
  line,
  reportedAt,
  failedHeadcode,
  limit,
}: {
  location: string;
  line: Line;
  reportedAt: string;
  failedHeadcode?: string;
  limit: number;
}): Promise<AffectedServicesResult> {
  const locationCode = requireLocation(location);

  const result = findAffectedServices({
    services: await getScheduledServices(),
    locationCode,
    line,
    reportedAt,
    failedHeadcode,
    limit,
  });

  getLogger().info(
    { locationCode, line, totalMatched: result.totalMatched },
    'affected services found',
  );

  return result;
}

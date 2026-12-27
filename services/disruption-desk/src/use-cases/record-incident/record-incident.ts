import { saveIncident } from '@adapters/secondary/in-memory-incident-adapter';
import { createIncidentRecord } from '@domain/incident';
import type {
  IncidentRecord,
  IncidentType,
  Line,
} from '@gilmore-rail/shared-domain';
import { getISOString, getLogger, requireLocation } from '@shared';

export async function recordIncidentUseCase({
  location,
  line,
  incidentType,
  summary,
}: {
  location: string;
  line: Line;
  incidentType: IncidentType;
  summary: string;
}): Promise<IncidentRecord> {
  const incident = await saveIncident(
    createIncidentRecord(
      { locationCode: requireLocation(location), line, incidentType, summary },
      getISOString(),
    ),
  );

  getLogger().info(
    {
      reference: incident.reference,
      locationCode: incident.locationCode,
      incidentType,
    },
    'incident recorded',
  );

  return incident;
}

import type { IncidentRecord } from '@gilmore-rail/shared-domain';

// lives only as long as the agent's session microvm. the incident team's own api and table
// arrive in article 2, and the desk's event log is deliberately not the incident record
const incidents = new Map<string, IncidentRecord>();

export async function saveIncident(
  incident: IncidentRecord,
): Promise<IncidentRecord> {
  incidents.set(incident.reference, incident);
  return incident;
}

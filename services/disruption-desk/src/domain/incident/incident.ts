import type {
  Disruption,
  IncidentRecord,
  RecoveryPlan,
} from '@gilmore-rail/shared-domain';

export const createIncidentReference = (
  random: () => number = Math.random,
): string => `GR-${String(Math.floor(random() * 9000) + 1000)}`;

export function createIncidentRecord(
  incident: Pick<
    Disruption,
    'locationCode' | 'line' | 'incidentType' | 'summary'
  >,
  recordedAt: string,
  reference: string = createIncidentReference(),
): IncidentRecord {
  return { ...incident, reference, status: 'open', recordedAt };
}

const REFERENCE = /\bGR-\d{4}\b/;

export const findIncidentReference = (text: string): string | undefined =>
  text.match(REFERENCE)?.[0];

// added in code, as a model can forget it
export function withIncidentReference(
  plan: RecoveryPlan,
  reference: string | undefined,
): RecoveryPlan {
  if (!reference || plan.summary.includes(reference)) return plan;
  return { ...plan, summary: `Incident ${reference}: ${plan.summary}` };
}

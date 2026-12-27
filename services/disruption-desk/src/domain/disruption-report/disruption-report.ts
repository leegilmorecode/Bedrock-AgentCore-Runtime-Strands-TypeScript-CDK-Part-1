import type { IncidentType } from '@gilmore-rail/shared-domain';

const CLOCK_TIME = /\b([01]?\d|2[0-3]):[0-5]\d\b/;
const HEADCODE = /\b\d[A-Z]\d{2}\b/g;

// facts the report states outright are read in code, so they do not depend on the model
export const statesClockTime = (report: string): boolean =>
  CLOCK_TIME.test(report);

// only when the report names one train: with several, it does not say which of them failed
export function findFailedHeadcode(
  report: string,
  incidentType: IncidentType,
): string | undefined {
  if (incidentType !== 'unit-failure') return undefined;
  const headcodes = new Set(report.toUpperCase().match(HEADCODE));
  return headcodes.size === 1 ? [...headcodes][0] : undefined;
}

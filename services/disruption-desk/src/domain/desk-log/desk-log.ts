import type { DeskEvent, DisruptionStatus } from '@gilmore-rail/shared-domain';

const SEQ_DIGITS = 6;

export const disruptionPk = (disruptionId: string) =>
  `DISRUPTION#${disruptionId}`;
export const SUMMARY_SK = 'SUMMARY';
export const DISRUPTIONS_GSI_PK = 'DISRUPTIONS';
export const eventSk = (seq: number) =>
  `EVENT#${String(seq).padStart(SEQ_DIGITS, '0')}`;
export const LAST_EVENT_SK = eventSk(10 ** SEQ_DIGITS - 1);

// which events move the disruption on, as shown in the incident log
export function statusAfter(event: DeskEvent): DisruptionStatus | undefined {
  switch (event.kind) {
    case 'plan':
      return 'plan-ready';
    case 'error':
      return 'failed';
    case 'decision':
      return event.decision === 'accepted' ? 'accepted' : 'live';
    default:
      return undefined;
  }
}

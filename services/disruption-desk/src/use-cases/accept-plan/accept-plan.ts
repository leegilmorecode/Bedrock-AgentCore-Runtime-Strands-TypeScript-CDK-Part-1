import { ValidationError } from '@errors/index';
import type { StoredDeskEvent } from '@gilmore-rail/shared-domain';
import { getISOString, getLogger } from '@shared';
import {
  getDisruptionSummary,
  listEventsAfter,
} from '@use-cases/list-disruption-events';
import { appendDeskEvent } from '@use-cases/relay-desk-run';

export async function acceptPlanUseCase(
  disruptionId: string,
): Promise<StoredDeskEvent> {
  const disruption = await getDisruptionSummary(disruptionId);
  if (disruption.status !== 'plan-ready') {
    throw new ValidationError('Only a proposed plan can be accepted');
  }

  const events = await listEventsAfter(disruptionId, 0);
  const event = await appendDeskEvent(
    disruptionId,
    (events.at(-1)?.seq ?? 0) + 1,
    { kind: 'decision', at: getISOString(), decision: 'accepted' },
  );

  getLogger().info({ disruptionId }, 'plan accepted');
  return event;
}

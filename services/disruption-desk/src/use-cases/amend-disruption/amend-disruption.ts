import { ValidationError } from '@errors/index';
import { getISOString, getLogger } from '@shared';
import {
  getDisruptionSummary,
  listEventsAfter,
} from '@use-cases/list-disruption-events';
import {
  appendDeskEvent,
  type DeskEventSink,
  relayDeskRunUseCase,
} from '@use-cases/relay-desk-run';

// the agent keeps no memory yet, so the desk hands it the report, its last plan and the change
export async function amendDisruptionUseCase(
  disruptionId: string,
  note: string,
  sink: DeskEventSink,
): Promise<void> {
  const disruption = await getDisruptionSummary(disruptionId);
  if (disruption.status !== 'plan-ready') {
    throw new ValidationError('Only a proposed plan can be amended');
  }

  const events = await listEventsAfter(disruptionId, 0);
  const previousPlan = events.findLast((event) => event.kind === 'plan');
  if (previousPlan?.kind !== 'plan') {
    throw new ValidationError('There is no plan to amend');
  }

  let seq = (events.at(-1)?.seq ?? 0) + 1;
  sink(
    await appendDeskEvent(disruptionId, seq++, {
      kind: 'decision',
      at: getISOString(),
      decision: 'amended',
      note,
    }),
  );

  getLogger().info({ disruptionId }, 'plan amendment requested');

  await relayDeskRunUseCase(
    {
      disruptionId,
      report: disruption.report,
      amendment: { note, previousPlan: previousPlan.plan },
    },
    seq,
    sink,
  );
}

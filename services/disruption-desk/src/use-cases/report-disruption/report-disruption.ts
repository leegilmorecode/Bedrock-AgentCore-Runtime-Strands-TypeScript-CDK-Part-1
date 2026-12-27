import { randomUUID } from 'node:crypto';

import { putItem } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import { DISRUPTIONS_GSI_PK, disruptionPk, SUMMARY_SK } from '@domain/desk-log';
import type { DisruptionSummary } from '@gilmore-rail/shared-domain';
import { getISOString, getLogger } from '@shared';
import {
  type DeskEventSink,
  relayDeskRunUseCase,
} from '@use-cases/relay-desk-run';

const tableName = config.get('tableName');

export async function reportDisruptionUseCase(
  report: string,
  onCreated: (disruptionId: string) => void,
  sink: DeskEventSink,
): Promise<void> {
  const disruptionId = randomUUID();
  const created = getISOString();

  const summary: DisruptionSummary = {
    disruptionId,
    report,
    status: 'live',
    created,
    updated: created,
  };
  await putItem(tableName, {
    pk: disruptionPk(disruptionId),
    sk: SUMMARY_SK,
    gsi1pk: DISRUPTIONS_GSI_PK,
    gsi1sk: created,
    ...summary,
  });

  getLogger().info({ disruptionId }, 'disruption reported');
  onCreated(disruptionId);

  await relayDeskRunUseCase({ disruptionId, report }, 1, sink);
}

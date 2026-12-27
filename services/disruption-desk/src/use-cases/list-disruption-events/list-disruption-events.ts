import { getItem, queryItems } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import {
  disruptionPk,
  eventSk,
  LAST_EVENT_SK,
  SUMMARY_SK,
} from '@domain/desk-log';
import { ResourceNotFoundError } from '@errors/index';
import type {
  DisruptionSummary,
  StoredDeskEvent,
} from '@gilmore-rail/shared-domain';
import { stripInternalKeys } from '@shared';

const tableName = config.get('tableName');

export async function getDisruptionSummary(
  disruptionId: string,
): Promise<DisruptionSummary> {
  const item = await getItem<Record<string, unknown>>(tableName, {
    pk: disruptionPk(disruptionId),
    sk: SUMMARY_SK,
  });
  if (!item) {
    throw new ResourceNotFoundError(`Disruption ${disruptionId} not found`);
  }
  return stripInternalKeys(item) as DisruptionSummary;
}

export async function listEventsAfter(
  disruptionId: string,
  after: number,
): Promise<StoredDeskEvent[]> {
  const items = await queryItems<Record<string, unknown>>(tableName, {
    partitionKeyValue: disruptionPk(disruptionId),
    sortKeyBetween: [eventSk(after + 1), LAST_EVENT_SK],
    limit: 200,
  });
  return items.map(stripInternalKeys) as StoredDeskEvent[];
}

export async function listDisruptionEventsUseCase(
  disruptionId: string,
  after: number,
): Promise<{ disruption: DisruptionSummary; events: StoredDeskEvent[] }> {
  const [disruption, events] = await Promise.all([
    getDisruptionSummary(disruptionId),
    listEventsAfter(disruptionId, after),
  ]);
  return { disruption, events };
}

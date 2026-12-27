import { queryItems } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import { DISRUPTIONS_GSI_PK } from '@domain/desk-log';
import type { DisruptionSummary } from '@gilmore-rail/shared-domain';
import { stripInternalKeys } from '@shared';

const tableName = config.get('tableName');

export async function listDisruptionsUseCase(): Promise<DisruptionSummary[]> {
  const items = await queryItems<Record<string, unknown>>(tableName, {
    indexName: 'gsi1',
    partitionKeyName: 'gsi1pk',
    partitionKeyValue: DISRUPTIONS_GSI_PK,
    newestFirst: true,
    limit: 25,
  });

  return items.map((item) => stripInternalKeys(item) as DisruptionSummary);
}

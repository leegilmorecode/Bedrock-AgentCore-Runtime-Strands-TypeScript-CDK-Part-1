import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { config } from '@config';

const client = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: config.get('region') }),
  { marshallOptions: { removeUndefinedValues: true } },
);

export async function putItem<T extends Record<string, unknown>>(
  tableName: string,
  item: T,
): Promise<T> {
  await client.send(
    new PutCommand({
      TableName: tableName,
      Item: item,
      ConditionExpression: 'attribute_not_exists(pk)',
    }),
  );
  return item;
}

export async function getItem<T>(
  tableName: string,
  key: { pk: string; sk: string },
): Promise<T | undefined> {
  const { Item } = await client.send(
    new GetCommand({ TableName: tableName, Key: key }),
  );
  return Item as T | undefined;
}

export async function updateItem(
  tableName: string,
  key: { pk: string; sk: string },
  values: Record<string, unknown>,
): Promise<void> {
  const entries = Object.entries(values);
  await client.send(
    new UpdateCommand({
      TableName: tableName,
      Key: key,
      ConditionExpression: 'attribute_exists(pk)',
      UpdateExpression: `SET ${entries.map((_, i) => `#k${i} = :v${i}`).join(', ')}`,
      ExpressionAttributeNames: Object.fromEntries(
        entries.map(([name], i) => [`#k${i}`, name]),
      ),
      ExpressionAttributeValues: Object.fromEntries(
        entries.map(([, value], i) => [`:v${i}`, value]),
      ),
    }),
  );
}

export async function queryItems<T>(
  tableName: string,
  {
    indexName,
    partitionKeyName = 'pk',
    partitionKeyValue,
    sortKeyName = 'sk',
    sortKeyBetween,
    newestFirst = false,
    limit = 100,
  }: {
    indexName?: string;
    partitionKeyName?: string;
    partitionKeyValue: string;
    sortKeyName?: string;
    sortKeyBetween?: [string, string];
    newestFirst?: boolean;
    limit?: number;
  },
): Promise<T[]> {
  const { Items = [] } = await client.send(
    new QueryCommand({
      TableName: tableName,
      IndexName: indexName,
      KeyConditionExpression: sortKeyBetween
        ? '#pk = :pk AND #sk BETWEEN :from AND :to'
        : '#pk = :pk',
      ExpressionAttributeNames: {
        '#pk': partitionKeyName,
        ...(sortKeyBetween && { '#sk': sortKeyName }),
      },
      ExpressionAttributeValues: {
        ':pk': partitionKeyValue,
        ...(sortKeyBetween && {
          ':from': sortKeyBetween[0],
          ':to': sortKeyBetween[1],
        }),
      },
      ScanIndexForward: !newestFirst,
      Limit: limit,
    }),
  );
  return Items as T[];
}

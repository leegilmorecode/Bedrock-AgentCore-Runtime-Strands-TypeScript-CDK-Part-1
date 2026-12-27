import type * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';

import { Construct } from 'constructs';

interface DynamoDbTableProps
  extends Pick<
    dynamodb.TablePropsV2,
    | 'removalPolicy'
    | 'partitionKey'
    | 'sortKey'
    | 'tableName'
    | 'globalSecondaryIndexes'
  > {
  partitionKey: dynamodb.Attribute;
  sortKey: dynamodb.Attribute;
  removalPolicy: cdk.RemovalPolicy;
  tableName: string;
  globalSecondaryIndexes?: dynamodb.GlobalSecondaryIndexPropsV2[];
}

type FixedDynamoDbTableProps = Omit<
  dynamodb.TablePropsV2,
  | 'removalPolicy'
  | 'partitionKey'
  | 'sortKey'
  | 'tableName'
  | 'globalSecondaryIndexes'
>;

export class DynamoDbTable extends Construct {
  public readonly table: dynamodb.TableV2;

  constructor(scope: Construct, id: string, props: DynamoDbTableProps) {
    super(scope, id);

    const fixedProps: FixedDynamoDbTableProps = {
      billing: dynamodb.Billing.onDemand(),
      encryption: dynamodb.TableEncryptionV2.awsManagedKey(),
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
    };

    this.table = new dynamodb.TableV2(this, `${id}Table`, {
      ...fixedProps,
      ...props,
    });
  }
}

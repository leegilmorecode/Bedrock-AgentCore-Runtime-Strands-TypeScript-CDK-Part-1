import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { describe, it } from 'vitest';

import { getEnvironmentConfig } from '../app-config';
import { DisruptionDeskStatefulStack } from './stateful';

describe('DisruptionDeskStatefulStack', () => {
  it('creates the desk event log table with an index for the incident log', () => {
    const { env, stateful, shared } = getEnvironmentConfig('develop');
    const stack = new DisruptionDeskStatefulStack(new cdk.App(), 'Stateful', {
      env,
      stateful,
      shared,
    });

    const template = Template.fromStack(stack);
    template.resourceCountIs('AWS::DynamoDB::GlobalTable', 1);
    template.hasResourceProperties('AWS::DynamoDB::GlobalTable', {
      TableName: 'gilmore-rail-desk-events-develop',
      GlobalSecondaryIndexes: [Match.objectLike({ IndexName: 'gsi1' })],
    });
  });
});

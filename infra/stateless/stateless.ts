import * as path from 'node:path';

import * as cdk from 'aws-cdk-lib';
import type * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import type { Construct } from 'constructs';

import type { EnvironmentConfig, LogLevel } from '../app-config';
import {
  AgentRuntime,
  ModelCostMonitoring,
  StaticAssetsBucket,
  WebFunction,
  WebFunctionDistribution,
} from '../app-constructs';
import type { Stage } from '../types';
import { getRemovalPolicyFromStage } from '../utils';

export interface StatelessStackProps extends cdk.StackProps {
  stateless: EnvironmentConfig['stateless'];
  shared: {
    stage: Stage | string;
    serviceName: string;
    logLevel: LogLevel;
    appVersion: string;
  };
  stateful: {
    tableName: string;
  };
  table: dynamodb.ITableV2;
  // the built console (vite's dist folder)
  consolePath: string;
}

const deskServicePath = path.join(__dirname, '../../services/disruption-desk');

export class DisruptionDeskStatelessStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: StatelessStackProps) {
    super(scope, id, props);

    const {
      shared: { stage, serviceName, logLevel, appVersion },
      stateless: { webFunction: webFunctionConfig, agent, costMonitoring },
      stateful: { tableName },
      table,
      consolePath,
    } = props;

    const removalPolicy = getRemovalPolicyFromStage(stage);

    const { runtime } = new AgentRuntime(this, 'DisruptionDeskAgent', {
      runtimeName: `gilmore_rail_desk_${stage.replace(/[^a-zA-Z0-9]/g, '_')}`,
      description: `GilmoreRAIL Disruption Desk agent ${stage} (${appVersion})`,
      entry: path.join(deskServicePath, 'src/agent-server.ts'),
      dockerfile: path.join(deskServicePath, 'Dockerfile'),
      modelId: agent.modelId,
      idleSessionTimeout: cdk.Duration.minutes(agent.idleSessionTimeoutMinutes),
      maxLifetime: cdk.Duration.hours(agent.maxLifetimeHours),
      environmentVariables: {
        STAGE: stage,
        APP_REGION: this.region,
        SERVICE_NAME: `${serviceName}-agent`,
        LOG_LEVEL: logLevel,
        APP_VERSION: appVersion,
        MODEL_ID: agent.modelId,
        MODEL_EFFORT: agent.effort,
        MODEL_MAX_TOKENS: String(agent.maxTokens),
      },
    });

    const { webFunction, endpoint } = new WebFunction(this, 'DeskBff', {
      webFunctionName: `gilmore-rail-desk-bff-${stage}`,
      entry: path.join(deskServicePath, 'src/bff-server.ts'),
      revisionDescription: `GilmoreRAIL Disruption Desk BFF ${stage} (${appVersion})`,
      removalPolicy,
      timeout: cdk.Duration.seconds(webFunctionConfig.timeoutSeconds),
      maxConcurrencyPerEnvironment:
        webFunctionConfig.maxConcurrencyPerEnvironment,
      maxEnvironments: webFunctionConfig.maxEnvironments,
      rateLimit: webFunctionConfig.rateLimit,
      environment: {
        STAGE: stage,
        TABLE_NAME: tableName,
        APP_REGION: this.region,
        SERVICE_NAME: `${serviceName}-bff`,
        LOG_LEVEL: logLevel,
        APP_VERSION: appVersion,
        AGENT_RUNTIME_ARN: runtime.agentRuntimeArn,
        MODEL_ID: agent.modelId,
      },
    });

    table.grantReadWriteData(webFunction);
    runtime.grantInvokeRuntime(webFunction);
    webFunction.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['bedrock-agentcore:GetAgentRuntime'],
        resources: [runtime.agentRuntimeArn],
      }),
    );

    const { bucket: consoleBucket } = new StaticAssetsBucket(
      this,
      'ConsoleAssets',
      { removalPolicy },
    );

    const { distribution } = new WebFunctionDistribution(
      this,
      'DeskDistribution',
      {
        webFunction,
        apiPathPattern: '/v1/*',
        site: consoleBucket,
        comment: `GilmoreRAIL Disruption Desk ${stage}`,
      },
    );

    new s3deploy.BucketDeployment(this, 'ConsoleDeployment', {
      sources: [s3deploy.Source.asset(consolePath)],
      destinationBucket: consoleBucket,
      distribution,
      distributionPaths: ['/*'],
    });

    const { dashboard } = new ModelCostMonitoring(this, 'ModelCost', {
      name: `gilmore-rail-desk-${stage}`,
      modelId: agent.modelId,
      ...costMonitoring,
    });

    new cdk.CfnOutput(this, 'ModelUsageDashboardUrl', {
      description: 'Model usage and estimated cost in cloudwatch',
      value: `https://${this.region}.console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards:name=${dashboard.dashboardName}`,
    });

    new cdk.CfnOutput(this, 'DistributionUrl', {
      description: 'The disruption desk console (via cloudfront)',
      value: `https://${distribution.distributionDomainName}`,
    });

    new cdk.CfnOutput(this, 'WebFunctionEndpointUrl', {
      description:
        'The bff endpoint (IAM auth, so unsigned requests get a 403)',
      value: `https://${endpoint.domainName}`,
    });

    new cdk.CfnOutput(this, 'AgentRuntimeArn', {
      description: 'The disruption desk agent on agentcore runtime',
      value: runtime.agentRuntimeArn,
    });
  }
}

#!/usr/bin/env node

import { existsSync } from 'node:fs';
import * as path from 'node:path';

import * as cdk from 'aws-cdk-lib';

import { getEnvironmentConfig } from '../app-config';
import { DisruptionDeskStatefulStack } from '../stateful/stateful';
import { DisruptionDeskStatelessStack } from '../stateless/stateless';
import { getStage } from '../utils';

const stage = getStage(process.env.STAGE as string);
if (!stage) {
  throw new Error('STAGE must be set (i.e. STAGE=develop)');
}

const consolePath = path.join(__dirname, '../../console/dist');
if (!existsSync(consolePath)) {
  throw new Error('Build the console first: pnpm build:console');
}

const appConfig = getEnvironmentConfig(stage);

const app = new cdk.App();

const statefulStack = new DisruptionDeskStatefulStack(
  app,
  `DisruptionDeskStatefulStack${stage}`,
  {
    env: appConfig.env,
    stateful: appConfig.stateful,
    shared: appConfig.shared,
    stackName: `gilmore-rail-desk-${stage}-stateful`,
  },
);

new DisruptionDeskStatelessStack(app, `DisruptionDeskStatelessStack${stage}`, {
  env: appConfig.env,
  stateless: appConfig.stateless,
  stateful: appConfig.stateful,
  shared: appConfig.shared,
  table: statefulStack.table,
  consolePath,
  stackName: `gilmore-rail-desk-${stage}-stateless`,
});

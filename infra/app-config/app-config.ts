import { execSync } from 'node:child_process';
import type { ModelPrices } from '../app-constructs/model-cost-monitoring';
import { Region, Stage } from '../types';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
// claude models only: use 'model-default', which sends no effort, for any other model
export type ModelEffort = 'low' | 'medium' | 'high' | 'model-default';

export interface EnvironmentConfig {
  shared: {
    stage: Stage | string;
    serviceName: string;
    logLevel: LogLevel;
    appVersion: string;
  };
  env: {
    account: string;
    region: string;
  };
  stateless: {
    webFunction: {
      maxConcurrencyPerEnvironment: number;
      maxEnvironments: number;
      rateLimit: number;
      // for a streaming response the timeout bounds the whole stream (3-900 seconds)
      timeoutSeconds: number;
    };
    agent: {
      // a bedrock model id or inference profile id
      modelId: string;
      effort: ModelEffort;
      maxTokens: number;
      idleSessionTimeoutMinutes: number;
      maxLifetimeHours: number;
    };
    costMonitoring: {
      // us dollars per million tokens for the agent's modelId: change them together
      prices: ModelPrices;
      hourlyCostAlarmUsd: number;
      // covers the whole account, not only this solution
      monthlyBudgetUsd: number;
      // who is emailed by the cost alarm and budget. leave empty for no emails
      alertEmail: string;
    };
  };
  stateful: {
    tableName: string;
  };
}

const getAppVersion = (): string => {
  if (process.env.APP_VERSION) return process.env.APP_VERSION;
  try {
    return execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
};

const appVersion = getAppVersion();

// todo: replace these placeholder account ids with your own before deploying
const accounts: Record<Stage, string> = {
  [Stage.develop]: '111111111111',
  [Stage.test]: '222222222222',
  [Stage.staging]: '333333333333',
  [Stage.prod]: '444444444444',
};

const region = Region.dublin;

const agent: EnvironmentConfig['stateless']['agent'] = {
  // nova 2 lite, called through the eu cross-region profile
  modelId: 'eu.amazon.nova-2-lite-v1:0',
  effort: 'model-default',
  maxTokens: 4096,
  idleSessionTimeoutMinutes: 15,
  maxLifetimeHours: 1,
};

// one person testing: end idle sessions sooner, as memory is billed until the session ends
const devAgent = { ...agent, idleSessionTimeoutMinutes: 5 };

const costMonitoring: EnvironmentConfig['stateless']['costMonitoring'] = {
  // nova 2 lite standard prices in eu-west-1, december 2026
  prices: { input: 0.374, cacheRead: 0.0935, cacheWrite: 0, output: 3.157 },
  // around 120 disruption reports in an hour
  hourlyCostAlarmUsd: 0.5,
  monthlyBudgetUsd: 5,
  // todo: add your own email address before deploying
  alertEmail: 'your.email@something.com',
};

const shared = (stage: string, logLevel: LogLevel) => ({
  stage,
  serviceName: `gilmore-rail-desk-${stage}`,
  logLevel,
  appVersion,
});

const stateful = (stage: string) => ({
  tableName: `gilmore-rail-desk-events-${stage}`,
});

export const getEnvironmentConfig = (stage: string): EnvironmentConfig => {
  switch (stage) {
    case Stage.test:
      return {
        shared: shared(Stage.test, 'DEBUG'),
        env: { account: accounts[Stage.test], region },
        stateless: {
          webFunction: {
            maxConcurrencyPerEnvironment: 64,
            maxEnvironments: 4,
            rateLimit: 200,
            timeoutSeconds: 300,
          },
          agent,
          costMonitoring,
        },
        stateful: stateful(Stage.test),
      };
    case Stage.staging:
      return {
        shared: shared(Stage.staging, 'INFO'),
        env: { account: accounts[Stage.staging], region },
        stateless: {
          webFunction: {
            maxConcurrencyPerEnvironment: 64,
            maxEnvironments: 10,
            rateLimit: 500,
            timeoutSeconds: 300,
          },
          agent: { ...agent, maxLifetimeHours: 8 },
          costMonitoring,
        },
        stateful: stateful(Stage.staging),
      };
    case Stage.prod:
      return {
        shared: shared(Stage.prod, 'INFO'),
        env: { account: accounts[Stage.prod], region },
        stateless: {
          webFunction: {
            maxConcurrencyPerEnvironment: 64,
            maxEnvironments: 50,
            rateLimit: 2000,
            timeoutSeconds: 300,
          },
          agent: { ...agent, maxLifetimeHours: 8 },
          costMonitoring,
        },
        stateful: stateful(Stage.prod),
      };
    case Stage.develop:
      return {
        shared: shared(Stage.develop, 'DEBUG'),
        env: { account: accounts[Stage.develop], region },
        stateless: {
          webFunction: {
            // 2 environments x 2 requests caps develop at 4 concurrent agent runs, bounding bedrock spend
            maxConcurrencyPerEnvironment: 2,
            maxEnvironments: 2,
            rateLimit: 100,
            timeoutSeconds: 300,
          },
          agent: devAgent,
          costMonitoring,
        },
        stateful: stateful(Stage.develop),
      };
    default:
      // ephemeral environments (i.e. pr-123) deploy to the develop account
      return {
        shared: shared(stage, 'DEBUG'),
        env: { account: accounts[Stage.develop], region },
        stateless: {
          webFunction: {
            // 2 environments x 2 requests caps develop at 4 concurrent agent runs, bounding bedrock spend
            maxConcurrencyPerEnvironment: 2,
            maxEnvironments: 2,
            rateLimit: 100,
            timeoutSeconds: 300,
          },
          agent: devAgent,
          costMonitoring,
        },
        stateful: stateful(stage),
      };
  }
};

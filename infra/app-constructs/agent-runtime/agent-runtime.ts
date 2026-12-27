import * as fs from 'node:fs';
import * as path from 'node:path';

import * as cdk from 'aws-cdk-lib';
import * as agentcore from 'aws-cdk-lib/aws-bedrockagentcore';
import { Platform } from 'aws-cdk-lib/aws-ecr-assets';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as esbuild from 'esbuild';

interface AgentRuntimeProps {
  // letters, numbers and underscores, starting with a letter, up to 48 characters
  runtimeName: string;
  description: string;
  // the typescript file that starts the agent's http server, bundled to index.mjs
  entry: string;
  // copied next to the bundle and built for linux/arm64
  dockerfile: string;
  // the bedrock model or inference profile the agent may invoke
  modelId: string;
  environmentVariables?: Record<string, string>;
  idleSessionTimeout: cdk.Duration;
  maxLifetime: cdk.Duration;
}

const inferenceProfilePrefix = /^(global|us|eu|apac|jp|au|ca)\./;

export class AgentRuntime extends Construct {
  public readonly runtime: agentcore.Runtime;

  constructor(scope: Construct, id: string, props: AgentRuntimeProps) {
    super(scope, id);

    const {
      runtimeName,
      description,
      entry,
      dockerfile,
      modelId,
      environmentVariables,
      idleSessionTimeout,
      maxLifetime,
    } = props;

    const buildDirectory = cdk.FileSystem.mkdtemp(
      `agent-runtime-${runtimeName}`,
    );
    esbuild.buildSync({
      entryPoints: [entry],
      outfile: path.join(buildDirectory, 'index.mjs'),
      bundle: true,
      platform: 'node',
      target: 'node24',
      format: 'esm',
      minify: true,
      sourcemap: true,
      sourcesContent: false,
      legalComments: 'none',
      logLevel: 'warning',
      // the agent sdk is esm only, while some of its dependencies still call require
      banner: {
        js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
      },
    });
    fs.copyFileSync(dockerfile, path.join(buildDirectory, 'Dockerfile'));

    this.runtime = new agentcore.Runtime(this, `${id}Runtime`, {
      runtimeName,
      description,
      agentRuntimeArtifact: agentcore.AgentRuntimeArtifact.fromAsset(
        buildDirectory,
        { platform: Platform.LINUX_ARM64 },
      ),
      protocolConfiguration: agentcore.ProtocolType.HTTP,
      networkConfiguration:
        agentcore.RuntimeNetworkConfiguration.usingPublicNetwork(),
      lifecycleConfiguration: {
        idleRuntimeSessionTimeout: idleSessionTimeout,
        maxLifetime,
      },
      environmentVariables,
    });

    // the default execution role covers ecr, logs, x-ray and metrics, but not bedrock
    const baseModelId = modelId.replace(inferenceProfilePrefix, '');
    const { account } = cdk.Stack.of(this);
    this.runtime.role.addToPrincipalPolicy(
      new iam.PolicyStatement({
        actions: [
          'bedrock:InvokeModel',
          'bedrock:InvokeModelWithResponseStream',
        ],
        resources: [
          `arn:aws:bedrock:*::foundation-model/${baseModelId}*`,
          `arn:aws:bedrock:*:${account}:inference-profile/*${baseModelId}*`,
        ],
      }),
    );
  }
}

import * as path from 'node:path';

import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import * as esbuild from 'esbuild';

interface WebFunctionProps
  extends Pick<
    lambda.WebFunctionProps,
    | 'webFunctionName'
    | 'environment'
    | 'maxConcurrencyPerEnvironment'
    | 'revisionDescription'
  > {
  // the typescript file that starts the http server, bundled to a single index.js
  entry: string;
  webFunctionName: string;
  removalPolicy: cdk.RemovalPolicy;
  maxConcurrencyPerEnvironment: number;
  maxEnvironments?: number;
  rateLimit?: number;
  timeout?: cdk.Duration;
}

export class WebFunction extends Construct {
  public readonly webFunction: lambda.WebFunction;
  public readonly endpoint: lambda.WebFunctionEndpoint;
  public readonly logGroup: logs.LogGroup;

  constructor(scope: Construct, id: string, props: WebFunctionProps) {
    super(scope, id);

    const {
      entry,
      removalPolicy,
      maxEnvironments,
      rateLimit,
      environment,
      timeout,
      ...customProps
    } = props;

    this.logGroup = new logs.LogGroup(this, `${id}LogGroup`, {
      logGroupName: `/aws/lambda-web/${props.webFunctionName}`,
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy,
    });

    const fixedProps = {
      runtime: lambda.WebFunctionRuntime.NODEJS_24_X,
      // only cloudfront's signed requests get through
      defaultEndpointAuth: lambda.WebFunctionAuthType.IAM_AUTH,
      timeout: timeout ?? cdk.Duration.seconds(30),
      logGroup: this.logGroup,
      code: lambda.WebFunctionCode.fromAssetToManagedBucket(
        path.dirname(entry),
        {
          assetHashType: cdk.AssetHashType.OUTPUT,
          bundling: {
            image: cdk.DockerImage.fromRegistry(
              'public.ecr.aws/docker/library/node:24',
            ),
            local: {
              tryBundle(outputDir: string): boolean {
                esbuild.buildSync({
                  entryPoints: [entry],
                  outfile: path.join(outputDir, 'index.js'),
                  bundle: true,
                  platform: 'node',
                  target: 'node24',
                  format: 'cjs',
                  minify: true,
                  sourcemap: true,
                  sourcesContent: false,
                  legalComments: 'none',
                  logLevel: 'warning',
                });
                return true;
              },
            },
          },
        },
      ),
    };

    this.webFunction = new lambda.WebFunction(this, `${id}WebFunction`, {
      ...fixedProps,
      ...customProps,
      environment: {
        NODE_OPTIONS: '--enable-source-maps',
        ...environment,
      },
      defaultEndpoint: {
        maxEnvironments,
        rateLimit,
      },
    });

    this.endpoint = this.webFunction.endpoint;
  }
}

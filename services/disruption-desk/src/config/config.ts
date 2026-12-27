type ConfigSchema = {
  stage: string;
  region: string;
  serviceName: string;
  appVersion: string;
  logLevel: string;
  port: string;
  httpEndpoint: string;
  tableName: string;
  agentRuntimeArn: string;
  agentUrl: string;
  modelId: string;
  modelEffort: string;
  modelMaxTokens: string;
};

const schema: Record<keyof ConfigSchema, { env: string[]; default: string }> = {
  stage: { env: ['STAGE'], default: 'local' },
  region: { env: ['AWS_REGION', 'APP_REGION'], default: 'eu-west-1' },
  serviceName: { env: ['SERVICE_NAME'], default: 'gilmore-rail-desk-local' },
  appVersion: { env: ['APP_VERSION'], default: 'local' },
  logLevel: { env: ['LOG_LEVEL'], default: 'info' },
  // agentcore runtime's http contract: 0.0.0.0:8080
  port: { env: ['PORT'], default: '8080' },
  // lambda web functions tell us where to listen (host:port)
  httpEndpoint: {
    env: ['AWS_LAMBDA_HTTP_ENDPOINT'],
    default: 'localhost:3000',
  },
  tableName: { env: ['TABLE_NAME'], default: '' },
  agentRuntimeArn: { env: ['AGENT_RUNTIME_ARN'], default: '' },
  // local only: call the agent container directly rather than through agentcore
  agentUrl: { env: ['AGENT_URL'], default: '' },
  modelId: { env: ['MODEL_ID'], default: 'eu.amazon.nova-2-lite-v1:0' },
  modelEffort: { env: ['MODEL_EFFORT'], default: 'model-default' },
  modelMaxTokens: { env: ['MODEL_MAX_TOKENS'], default: '4096' },
};

const loaded: ConfigSchema = Object.entries(schema).reduce(
  (acc, [key, { env, default: def }]) => {
    const value = env.map((name) => process.env[name]).find(Boolean);
    acc[key as keyof ConfigSchema] = value ?? def;
    return acc;
  },
  {} as ConfigSchema,
);

class Config {
  private values: ConfigSchema;
  constructor(values: ConfigSchema) {
    this.values = values;
  }
  get<K extends keyof ConfigSchema>(key: K): ConfigSchema[K] {
    if (!(key in this.values)) {
      throw new Error(`Unknown config key: ${String(key)}`);
    }
    return this.values[key];
  }
}

export const config = new Config(loaded);

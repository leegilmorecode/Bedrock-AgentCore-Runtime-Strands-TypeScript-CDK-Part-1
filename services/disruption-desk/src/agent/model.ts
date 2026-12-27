import { config } from '@config';
import { BedrockModel } from '@strands-agents/sdk';

// created per invocation: on platform v2 a session's credentials only exist once it starts
export function createModel(): BedrockModel {
  const effort = config.get('modelEffort');
  return new BedrockModel({
    region: config.get('region'),
    modelId: config.get('modelId'),
    maxTokens: Number(config.get('modelMaxTokens')),
    // one cache point after the system prompt, if the model supports it, which covers the tool definitions before it
    cacheConfig: {
      strategy: 'auto',
      toolsTTL: false,
      systemPromptTTL: true,
      messagesTTL: false,
    },
    ...(effort !== 'model-default' && {
      additionalRequestFields: { output_config: { effort } },
    }),
  });
}

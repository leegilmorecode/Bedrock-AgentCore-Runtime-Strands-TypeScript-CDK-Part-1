import {
  BedrockAgentCoreClient,
  InvokeAgentRuntimeCommand,
} from '@aws-sdk/client-bedrock-agentcore';
import {
  BedrockAgentCoreControlClient,
  GetAgentRuntimeCommand,
} from '@aws-sdk/client-bedrock-agentcore-control';
import { config } from '@config';
import type { InvocationRequest } from '@schemas/invocation-request';
import { parseSseData } from '@shared/sse';

const region = config.get('region');
const agentRuntimeArn = config.get('agentRuntimeArn');
const agentUrl = config.get('agentUrl');

const dataClient = new BedrockAgentCoreClient({ region });
const controlClient = new BedrockAgentCoreControlClient({ region });

// the disruption id doubles as the runtime session id, so one incident maps to one session
export async function* invokeDeskAgent(
  request: InvocationRequest,
): AsyncGenerator<unknown> {
  if (agentUrl) {
    const response = await fetch(`${agentUrl}/invocations`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream',
      },
      body: JSON.stringify(request),
    });
    if (!response.ok || !response.body) {
      throw new Error(`local agent returned ${response.status}`);
    }
    yield* parseSseData(response.body);
    return;
  }

  const { response } = await dataClient.send(
    new InvokeAgentRuntimeCommand({
      agentRuntimeArn,
      runtimeSessionId: request.disruptionId,
      contentType: 'application/json',
      accept: 'text/event-stream',
      payload: new TextEncoder().encode(JSON.stringify(request)),
    }),
  );
  if (!response) throw new Error('agent runtime returned no response body');

  yield* parseSseData(response as AsyncIterable<Uint8Array>);
}

export async function getAgentRuntimeStatus(): Promise<string> {
  if (!agentRuntimeArn) return agentUrl ? 'LOCAL' : 'UNKNOWN';

  const { status } = await controlClient.send(
    new GetAgentRuntimeCommand({
      agentRuntimeId: agentRuntimeArn.split('/').pop(),
    }),
  );
  return status ?? 'UNKNOWN';
}

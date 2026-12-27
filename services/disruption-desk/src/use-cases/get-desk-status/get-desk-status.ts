import { getAgentRuntimeStatus } from '@adapters/secondary/agent-runtime-adapter';
import { config } from '@config';
import { getLogger } from '@shared';

export interface DeskStatus {
  model: string;
  runtime: string;
}

export async function getDeskStatusUseCase(): Promise<DeskStatus> {
  // i.e. eu.amazon.nova-2-lite-v1:0 is shown as nova-2-lite
  const model = config
    .get('modelId')
    .replace(/^(.*\.)?(amazon|anthropic)\./, '')
    .replace(/-v\d+(:\d+)?$/, '');

  try {
    return { model, runtime: await getAgentRuntimeStatus() };
  } catch (error) {
    getLogger().warn({ err: error }, 'could not read the agent runtime status');
    return { model, runtime: 'UNKNOWN' };
  }
}

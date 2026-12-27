import type { DeskEvent } from '@gilmore-rail/shared-domain';
import {
  type BaseModelConfig,
  type Message,
  Model,
  type ModelStreamEvent,
  type StreamOptions,
} from '@strands-agents/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls = { extractor: 0, desk: 0 };
let deskToolNames: string[] = [];

// extracts the disruption, then asks for the same tool forever and never proposes a plan
class LoopingModel extends Model<BaseModelConfig> {
  updateConfig(): void {}

  getConfig(): BaseModelConfig {
    return { modelId: 'looping' };
  }

  async *stream(
    _messages: Message[],
    options?: StreamOptions,
  ): AsyncIterable<ModelStreamEvent> {
    const isDesk = options?.toolSpecs?.some(
      ({ name }) => name === 'findAffectedServices',
    );
    calls[isDesk ? 'desk' : 'extractor'] += 1;
    if (isDesk) {
      deskToolNames = options?.toolSpecs?.map(({ name }) => name) ?? [];
    }

    const name = isDesk
      ? 'findAffectedServices'
      : (options?.toolSpecs?.[0]?.name ?? 'missing');
    const input = isDesk
      ? { location: 'GRA', line: 'up', reportedAt: '11:00' }
      : {
          locationCode: 'GRA',
          line: 'up',
          incidentType: 'unit-failure',
          reportedAt: '11:00',
          summary: 'Unit failure at Grantham',
        };

    yield { type: 'modelMessageStartEvent', role: 'assistant' };
    yield {
      type: 'modelContentBlockStartEvent',
      start: {
        type: 'toolUseStart',
        name,
        toolUseId: `tool-${calls.extractor}-${calls.desk}`,
      },
    };
    yield {
      type: 'modelContentBlockDeltaEvent',
      delta: { type: 'toolUseInputDelta', input: JSON.stringify(input) },
    };
    yield { type: 'modelContentBlockStopEvent' };
    yield { type: 'modelMessageStopEvent', stopReason: 'toolUse' };
  }
}

vi.mock('@agent/model', () => ({ createModel: () => new LoopingModel() }));

import { runDisruptionDeskUseCase } from './run-disruption-desk';

beforeEach(() => {
  calls.extractor = 0;
  calls.desk = 0;
  deskToolNames = [];
});

describe('runDisruptionDeskUseCase', () => {
  it('stops an agent that is stuck in a loop and reports an error', async () => {
    const events: DeskEvent[] = [];

    await runDisruptionDeskUseCase(
      {
        disruptionId: '4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b',
        report: 'Unit failure at Grantham at 11:00',
      },
      (event) => events.push(event),
    );

    expect(deskToolNames).toContain('recordIncident');
    expect(calls).toEqual({ extractor: 1, desk: 9 });
    expect(events.map(({ kind }) => kind)).toContain('parse');
    expect(events.at(-1)?.kind).toBe('error');
    expect(events.some(({ kind }) => kind === 'plan')).toBe(false);
  }, 20_000);

  it('cannot open a second incident when a plan is amended', async () => {
    await runDisruptionDeskUseCase(
      {
        disruptionId: '4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b',
        report: 'Unit failure at Grantham at 11:00',
        amendment: {
          note: 'Use the Doncaster unit instead',
          previousPlan: {
            summary: 'Incident GR-2995: Hold 1E18.',
            steps: ['Hold 1E18.'],
          },
        },
      },
      () => undefined,
    );

    expect(deskToolNames).toContain('findAvailableUnits');
    expect(deskToolNames).not.toContain('recordIncident');
  }, 20_000);
});

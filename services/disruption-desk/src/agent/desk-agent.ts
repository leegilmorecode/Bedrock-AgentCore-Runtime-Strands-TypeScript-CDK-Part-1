import { deskTools } from '@adapters/primary/tools';
import { Agent, type InvokeLimits } from '@strands-agents/sdk';
import { createModel } from './model';
import { DESK_SYSTEM_PROMPT, EXTRACTOR_SYSTEM_PROMPT } from './prompts';

// a turn is one model call plus the tools it asks for. a normal run takes 1 and 4, so together these
// stop a run that is stuck in a loop at 12 model calls, before it can run up a bill
export const EXTRACTOR_LIMITS: InvokeLimits = { turns: 3 };
export const DESK_LIMITS: InvokeLimits = { turns: 9 };

// a fresh agent per invocation: nothing is remembered between turns until memory arrives in article 4
export const createExtractorAgent = (): Agent =>
  new Agent({
    name: 'disruption-extractor',
    model: createModel(),
    systemPrompt: EXTRACTOR_SYSTEM_PROMPT,
    printer: false,
  });

// with an incident already open, the agent is not given the tool that would open a second one
export const createDeskAgent = (openIncident?: string): Agent =>
  new Agent({
    name: 'disruption-desk',
    model: createModel(),
    systemPrompt: DESK_SYSTEM_PROMPT,
    tools: openIncident
      ? deskTools.filter(({ name }) => name !== 'recordIncident')
      : deskTools,
    printer: false,
  });

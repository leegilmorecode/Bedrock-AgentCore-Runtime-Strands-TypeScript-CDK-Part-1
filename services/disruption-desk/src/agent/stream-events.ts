import {
  type DeskEvent,
  type ToolName,
  toolNames,
} from '@gilmore-rail/shared-domain';
import { getISOString } from '@shared/date-utils';
import type { AgentStreamEvent } from '@strands-agents/sdk';
import { describeToolResult } from './tool-details';

const isDeskTool = (name: string): name is ToolName =>
  (toolNames as readonly string[]).includes(name);

// maps the strands event stream to the handful of desk events the console shows
export function createStreamEventMapper() {
  let text = '';

  return (event: AgentStreamEvent): DeskEvent[] => {
    switch (event.type) {
      case 'modelStreamUpdateEvent': {
        const update = event.event;
        if (
          update.type === 'modelContentBlockDeltaEvent' &&
          update.delta.type === 'textDelta'
        ) {
          text += update.delta.text;
        }
        return [];
      }
      case 'modelMessageEvent': {
        const reasoning = text.trim();
        text = '';
        return event.stopReason === 'toolUse' && reasoning
          ? [{ kind: 'model', at: getISOString(), text: reasoning }]
          : [];
      }
      case 'afterToolCallEvent': {
        const { name } = event.toolUse;
        if (!isDeskTool(name)) return [];

        const { status, content } = event.result;
        const json = content.find((block) => block.type === 'jsonBlock');
        const message = content.find((block) => block.type === 'textBlock');

        if (status === 'error' || !json) {
          return [
            {
              kind: 'tool',
              at: getISOString(),
              tool: name,
              status: 'error',
              detail: message?.text ?? 'The tool returned an error.',
            },
          ];
        }

        return [
          {
            kind: 'tool',
            at: getISOString(),
            tool: name,
            status: 'success',
            detail: describeToolResult(name, json.json),
            result: json.json,
          },
        ];
      }
      default:
        return [];
    }
  };
}

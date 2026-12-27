import type {
  DisruptionSummary,
  StoredDeskEvent,
} from '@gilmore-rail/shared-domain';
import { readSse } from './read-sse';

export interface DeskStatus {
  model: string;
  runtime: string;
}

export interface StreamHandlers {
  onDisruption?: (disruptionId: string) => void;
  onEvent: (event: StoredDeskEvent) => void;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const { message } = await response.json().catch(() => ({ message: '' }));
    throw new Error(message || `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

async function stream(path: string, body: unknown, handlers: StreamHandlers) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'text/event-stream',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok || !response.body) {
    const { message } = await response.json().catch(() => ({ message: '' }));
    throw new Error(message || `Request failed (${response.status})`);
  }

  for await (const { event, data } of readSse(response.body)) {
    if (event === 'disruption') {
      handlers.onDisruption?.((data as { disruptionId: string }).disruptionId);
    } else if (event === 'desk') {
      handlers.onEvent(data as StoredDeskEvent);
    }
  }
}

export const reportDisruption = (report: string, handlers: StreamHandlers) =>
  stream('/v1/disruptions', { report }, handlers);

export const amendDisruption = (
  disruptionId: string,
  note: string,
  handlers: StreamHandlers,
) => stream(`/v1/disruptions/${disruptionId}/amendments`, { note }, handlers);

export const acceptPlan = (disruptionId: string) =>
  request<StoredDeskEvent>(`/v1/disruptions/${disruptionId}/accept`, {
    method: 'POST',
  });

export const listDisruptionEvents = (disruptionId: string, after: number) =>
  request<{ disruption: DisruptionSummary; events: StoredDeskEvent[] }>(
    `/v1/disruptions/${disruptionId}/events?after=${after}`,
  );

export const listDisruptions = () =>
  request<{ disruptions: DisruptionSummary[] }>('/v1/disruptions');

export const getDeskStatus = () => request<DeskStatus>('/v1/status');

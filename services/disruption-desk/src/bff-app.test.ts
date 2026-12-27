import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@adapters/secondary/dynamodb-adapter', () => ({
  putItem: vi.fn(async (_tableName: string, item: unknown) => item),
  getItem: vi.fn(),
  updateItem: vi.fn(),
  queryItems: vi.fn(async () => []),
}));

vi.mock('@adapters/secondary/agent-runtime-adapter', () => ({
  invokeDeskAgent: vi.fn(),
  getAgentRuntimeStatus: vi.fn(async () => 'READY'),
}));

import {
  getAgentRuntimeStatus,
  invokeDeskAgent,
} from '@adapters/secondary/agent-runtime-adapter';
import {
  getItem,
  putItem,
  queryItems,
  updateItem,
} from '@adapters/secondary/dynamodb-adapter';
import { createBffApp } from './bff-app';

const app = createBffApp();
const disruptionId = '4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b';
const at = '2026-12-27T14:38:02.000Z';

const plan = {
  summary: 'Hold 1S14 and cover 1A05 with 802 114.',
  steps: ['Hold 1S14 at Newark North Gate.'],
};

async function* agentEvents(events: unknown[]) {
  yield* events;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('POST /v1/disruptions', () => {
  it('streams the agent events and writes each one to the desk log first', async () => {
    vi.mocked(invokeDeskAgent).mockReturnValueOnce(
      agentEvents([
        { kind: 'input', at, text: 'A unit has failed at Grantham' },
        { kind: 'not-a-desk-event' },
        { kind: 'plan', at, plan },
      ]),
    );

    const response = await request(app)
      .post('/v1/disruptions')
      .send({ report: 'A unit has failed at Grantham' });

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/event-stream');
    expect(response.text).toMatch(
      /event: disruption\ndata: \{"disruptionId":"[0-9a-f-]{36}"\}/,
    );
    expect(response.text).toContain('id: 1\nevent: desk');
    expect(response.text).toContain('id: 2\nevent: desk');
    expect(response.text).not.toContain('not-a-desk-event');

    expect(putItem).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        sk: 'SUMMARY',
        status: 'live',
        gsi1pk: 'DISRUPTIONS',
      }),
    );
    expect(putItem).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ sk: 'EVENT#000002', kind: 'plan' }),
    );
    expect(updateItem).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ sk: 'SUMMARY' }),
      expect.objectContaining({ status: 'plan-ready' }),
    );
  });

  it('records an error event when the agent runtime fails', async () => {
    vi.mocked(invokeDeskAgent).mockImplementationOnce(() => {
      throw new Error('boom: secret detail');
    });

    const response = await request(app)
      .post('/v1/disruptions')
      .send({ report: 'A unit has failed at Grantham' });

    expect(response.text).toContain('"kind":"error"');
    expect(response.text).not.toContain('secret detail');
  });

  it('returns a 400 for an empty report', async () => {
    const response = await request(app)
      .post('/v1/disruptions')
      .send({ report: '' });

    expect(response.status).toBe(400);
    expect(invokeDeskAgent).not.toHaveBeenCalled();
  });
});

describe('GET /v1/disruptions/:id/events', () => {
  it('returns the events after a sequence number', async () => {
    vi.mocked(getItem).mockResolvedValueOnce({
      pk: `DISRUPTION#${disruptionId}`,
      sk: 'SUMMARY',
      disruptionId,
      report: 'x',
      status: 'live',
      created: at,
      updated: at,
    });
    vi.mocked(queryItems).mockResolvedValueOnce([
      {
        pk: 'p',
        sk: 'EVENT#000003',
        disruptionId,
        seq: 3,
        kind: 'model',
        at,
        text: 't',
      },
    ]);

    const response = await request(app).get(
      `/v1/disruptions/${disruptionId}/events?after=2`,
    );

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      { disruptionId, seq: 3, kind: 'model', at, text: 't' },
    ]);
    expect(queryItems).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        sortKeyBetween: ['EVENT#000003', 'EVENT#999999'],
      }),
    );
  });

  it('returns a 404 for an unknown disruption', async () => {
    vi.mocked(getItem).mockResolvedValueOnce(undefined);

    const response = await request(app).get(
      `/v1/disruptions/${disruptionId}/events`,
    );

    expect(response.status).toBe(404);
  });
});

describe('POST /v1/disruptions/:id/accept', () => {
  it('only accepts a proposed plan', async () => {
    vi.mocked(getItem).mockResolvedValueOnce({
      disruptionId,
      report: 'x',
      status: 'live',
      created: at,
      updated: at,
    });

    const response = await request(app).post(
      `/v1/disruptions/${disruptionId}/accept`,
    );

    expect(response.status).toBe(400);
    expect(putItem).not.toHaveBeenCalled();
  });
});

describe('GET /v1/status', () => {
  it('returns the model and runtime status', async () => {
    const response = await request(app).get('/v1/status');

    expect(response.body).toEqual({
      model: 'nova-2-lite',
      runtime: 'READY',
    });
    expect(getAgentRuntimeStatus).toHaveBeenCalled();
  });
});

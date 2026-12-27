import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@use-cases/run-disruption-desk', () => ({
  runDisruptionDeskUseCase: vi.fn(async (_request, emit) => {
    emit({ kind: 'input', at: '2026-12-27T14:38:02.000Z', text: 'x' });
    emit({ kind: 'done', at: '2026-12-27T14:38:30.000Z' });
  }),
}));

import { runDisruptionDeskUseCase } from '@use-cases/run-disruption-desk';
import { createAgentApp } from './agent-app';

const app = createAgentApp();
const disruptionId = '4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /ping', () => {
  it('reports healthy without a changing timestamp', async () => {
    const response = await request(app).get('/ping');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'Healthy' });
  });
});

describe('POST /invocations', () => {
  it('streams the desk events as server-sent events', async () => {
    const response = await request(app)
      .post('/invocations')
      .send({ disruptionId, report: 'A unit has failed at Grantham' });

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/event-stream');
    expect(response.text).toContain('data: {"kind":"input"');
    expect(response.text).toContain('data: {"kind":"done"');
  });

  it('returns a 400 without starting the agent for an invalid payload', async () => {
    const response = await request(app)
      .post('/invocations')
      .send({ disruptionId: 'nope', report: 'x' });

    expect(response.status).toBe(400);
    expect(runDisruptionDeskUseCase).not.toHaveBeenCalled();
  });
});

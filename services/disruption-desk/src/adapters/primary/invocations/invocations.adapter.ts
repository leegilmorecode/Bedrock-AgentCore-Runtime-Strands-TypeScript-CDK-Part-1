import { invocationRequestSchema } from '@schemas/invocation-request';
import { openSseStream, validate } from '@shared';
import { runDisruptionDeskUseCase } from '@use-cases/run-disruption-desk';
import type { RequestHandler } from 'express';

/**
 * The desk agent's entry point on AgentCore Runtime: takes a disruption report
 * and streams each step of the agent's work back as server-sent events.
 *
 * `POST /invocations` (AgentCore Runtime HTTP contract)
 */
export const invocationsAdapter: RequestHandler = async (req, res) => {
  const request = validate(invocationRequestSchema, req.body);

  const abort = new AbortController();
  const stream = openSseStream(res);
  res.on('close', () => {
    if (!res.writableFinished) abort.abort();
  });

  await runDisruptionDeskUseCase(
    request,
    (event) => stream.send(event),
    abort.signal,
  );

  stream.close();
};

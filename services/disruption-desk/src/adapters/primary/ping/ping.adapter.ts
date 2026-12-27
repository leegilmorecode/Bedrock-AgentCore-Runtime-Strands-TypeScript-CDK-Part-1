import type { RequestHandler } from 'express';

/**
 * Health check that AgentCore Runtime calls to confirm the agent is up
 * and ready to take work.
 *
 * `GET /ping`. Leaves out `time_of_last_update`: a timestamp that moves on
 * every ping stops the idle session timeout from firing.
 */
export const pingAdapter: RequestHandler = (_req, res) => {
  res.json({ status: 'Healthy' });
};

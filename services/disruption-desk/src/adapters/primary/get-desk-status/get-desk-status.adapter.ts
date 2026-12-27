import { getDeskStatusUseCase } from '@use-cases/get-desk-status';
import type { RequestHandler } from 'express';

/**
 * Tells the console which model the desk agent uses and whether its
 * AgentCore runtime is ready, for the status card on the left rail.
 *
 * `GET /v1/status`
 */
export const getDeskStatusAdapter: RequestHandler = async (_req, res) => {
  res.json(await getDeskStatusUseCase());
};

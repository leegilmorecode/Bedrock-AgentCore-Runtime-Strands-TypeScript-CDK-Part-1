import { listDisruptionsUseCase } from '@use-cases/list-disruptions';
import type { RequestHandler } from 'express';

/**
 * Returns the most recent disruptions, newest first, for the incident log.
 *
 * `GET /v1/disruptions`
 */
export const listDisruptionsAdapter: RequestHandler = async (_req, res) => {
  res.json({ disruptions: await listDisruptionsUseCase() });
};

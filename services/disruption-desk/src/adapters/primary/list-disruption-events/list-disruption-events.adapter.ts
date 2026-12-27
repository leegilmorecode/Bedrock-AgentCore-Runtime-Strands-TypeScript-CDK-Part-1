import { disruptionIdParamsSchema } from '@schemas/disruption-id-params';
import { listEventsQuerySchema } from '@schemas/list-events-query';
import { validate } from '@shared';
import { listDisruptionEventsUseCase } from '@use-cases/list-disruption-events';
import type { RequestHandler } from 'express';

/**
 * Returns a disruption and its agent activity after a given point, so the
 * console can catch up after a page refresh or a dropped stream.
 *
 * `GET /v1/disruptions/:id/events?after=<seq>`
 */
export const listDisruptionEventsAdapter: RequestHandler = async (req, res) => {
  const { id } = validate(disruptionIdParamsSchema, req.params);
  const { after } = validate(listEventsQuerySchema, req.query);

  res.json(await listDisruptionEventsUseCase(id, after));
};

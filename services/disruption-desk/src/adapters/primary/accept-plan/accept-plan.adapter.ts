import { disruptionIdParamsSchema } from '@schemas/disruption-id-params';
import { validate } from '@shared';
import { acceptPlanUseCase } from '@use-cases/accept-plan';
import type { RequestHandler } from 'express';

/**
 * Records that the duty controller has accepted the proposed recovery plan,
 * so the disruption shows as accepted on the desk and in the incident log.
 *
 * `POST /v1/disruptions/:id/accept`
 */
export const acceptPlanAdapter: RequestHandler = async (req, res) => {
  const { id } = validate(disruptionIdParamsSchema, req.params);

  res.status(201).json(await acceptPlanUseCase(id));
};

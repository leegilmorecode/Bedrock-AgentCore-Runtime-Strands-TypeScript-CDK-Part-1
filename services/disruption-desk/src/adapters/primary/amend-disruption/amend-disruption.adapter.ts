import { amendDisruptionSchema } from '@schemas/amend-disruption';
import { disruptionIdParamsSchema } from '@schemas/disruption-id-params';
import { openSseStream, validate } from '@shared';
import { amendDisruptionUseCase } from '@use-cases/amend-disruption';
import type { RequestHandler } from 'express';

/**
 * Lets the duty controller ask for changes to a proposed recovery plan,
 * then streams the agent's revised work back to the console as it happens.
 *
 * `POST /v1/disruptions/:id/amendments`
 */
export const amendDisruptionAdapter: RequestHandler = async (req, res) => {
  const { id } = validate(disruptionIdParamsSchema, req.params);
  const { note } = validate(amendDisruptionSchema, req.body);

  let stream: ReturnType<typeof openSseStream> | undefined;

  // the stream opens on the first event, so validation failures still return a plain 400
  await amendDisruptionUseCase(id, note, (event) => {
    stream ??= openSseStream(res);
    stream.send(event, { id: event.seq, event: 'desk' });
  });

  stream?.close();
};

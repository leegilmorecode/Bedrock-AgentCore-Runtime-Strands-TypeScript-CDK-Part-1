import { reportDisruptionSchema } from '@schemas/report-disruption';
import { openSseStream, validate } from '@shared';
import { reportDisruptionUseCase } from '@use-cases/report-disruption';
import type { RequestHandler } from 'express';

/**
 * Takes a free-text disruption report from the duty controller and streams
 * the agent's progress and recovery plan back to the console as it works.
 *
 * `POST /v1/disruptions`
 */
export const reportDisruptionAdapter: RequestHandler = async (req, res) => {
  const { report } = validate(reportDisruptionSchema, req.body);

  const stream = openSseStream(res);

  // if the controller closes the tab the run still completes, and the log has every event
  await reportDisruptionUseCase(
    report,
    (disruptionId) => stream.send({ disruptionId }, { event: 'disruption' }),
    (event) => stream.send(event, { id: event.seq, event: 'desk' }),
  );

  stream.close();
};

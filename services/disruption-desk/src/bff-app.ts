import { acceptPlanAdapter } from '@adapters/primary/accept-plan/accept-plan.adapter';
import { amendDisruptionAdapter } from '@adapters/primary/amend-disruption/amend-disruption.adapter';
import { getDeskStatusAdapter } from '@adapters/primary/get-desk-status/get-desk-status.adapter';
import { listDisruptionEventsAdapter } from '@adapters/primary/list-disruption-events/list-disruption-events.adapter';
import { listDisruptionsAdapter } from '@adapters/primary/list-disruptions/list-disruptions.adapter';
import { reportDisruptionAdapter } from '@adapters/primary/report-disruption/report-disruption.adapter';
import {
  errorHandler,
  notFoundHandler,
  requestContextMiddleware,
  securityHeadersMiddleware,
} from '@shared';
import express, { type Express } from 'express';

export function createBffApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestContextMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '16kb' }));

  app.get('/v1/status', getDeskStatusAdapter);
  app.get('/v1/disruptions', listDisruptionsAdapter);
  app.post('/v1/disruptions', reportDisruptionAdapter);
  app.get('/v1/disruptions/:id/events', listDisruptionEventsAdapter);
  app.post('/v1/disruptions/:id/accept', acceptPlanAdapter);
  app.post('/v1/disruptions/:id/amendments', amendDisruptionAdapter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

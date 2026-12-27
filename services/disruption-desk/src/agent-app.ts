import { invocationsAdapter } from '@adapters/primary/invocations/invocations.adapter';
import { pingAdapter } from '@adapters/primary/ping/ping.adapter';
import {
  errorHandler,
  notFoundHandler,
  requestContextMiddleware,
} from '@shared';
import express, { type Express } from 'express';

export function createAgentApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestContextMiddleware);
  app.use(express.json({ limit: '64kb' }));

  app.get('/ping', pingAdapter);
  app.post('/invocations', invocationsAdapter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

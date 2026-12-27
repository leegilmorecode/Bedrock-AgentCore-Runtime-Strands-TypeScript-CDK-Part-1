import { AsyncLocalStorage } from 'node:async_hooks';

import { config } from '@config';
import pino, { type Logger } from 'pino';

export const logger = pino({
  level: config.get('logLevel').toLowerCase(),
  base: {
    service: config.get('serviceName'),
    appVersion: config.get('appVersion'),
  },
  messageKey: 'message',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label) => ({ level: label.toUpperCase() }),
  },
});

interface RequestContext {
  requestId: string;
  logger: Logger;
}

// both servers handle concurrent requests, so request data never goes on the root logger
export const requestContext = new AsyncLocalStorage<RequestContext>();

export function getLogger(): Logger {
  return requestContext.getStore()?.logger ?? logger;
}

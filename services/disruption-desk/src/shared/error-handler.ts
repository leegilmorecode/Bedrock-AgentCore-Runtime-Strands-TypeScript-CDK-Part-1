import { ResourceNotFoundError, ValidationError } from '@errors/index';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { getLogger } from './logger';

type BodyParserError = Error & { type?: string };

// express 5 passes rejected promises from async handlers here, so adapters need no try/catch
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const logger = getLogger();

  if (res.headersSent) {
    logger.error({ err: error }, 'error after the response started');
    res.end();
    return;
  }

  if (error instanceof ValidationError) {
    logger.warn({ error: error.message }, 'validation error');
    res.status(400).json({ message: error.message });
    return;
  }

  if (error instanceof ResourceNotFoundError) {
    logger.warn({ error: error.message }, 'resource not found');
    res.status(404).json({ message: error.message });
    return;
  }

  const { type } = error as BodyParserError;
  if (type === 'entity.parse.failed') {
    logger.warn('invalid json body');
    res.status(400).json({ message: 'Invalid JSON body' });
    return;
  }
  if (type === 'entity.too.large') {
    logger.warn('request body too large');
    res.status(413).json({ message: 'Request body too large' });
    return;
  }

  logger.error({ err: error }, 'unhandled error');
  res.status(500).json({ message: 'An error has occurred' });
};

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ message: 'Not found' });
};

import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { pinoHttp } from 'pino-http';
import { logger, requestContext } from './logger';

const requestIdHeaders = [
  'lambda-web-request-id',
  'x-amzn-bedrock-agentcore-runtime-request-id',
];

const httpLogger = pinoHttp({
  logger,
  genReqId: (req) =>
    requestIdHeaders
      .map((header) => req.headers[header]?.toString())
      .find(Boolean) ?? randomUUID(),
  quietReqLogger: true,
  quietResLogger: true,
  customAttributeKeys: { reqId: 'requestId', responseTime: 'durationMs' },
  customSuccessMessage: () => 'request completed',
  customErrorMessage: () => 'request errored',
  customSuccessObject: (req, _res, value) => ({ ...value, req }),
  customErrorObject: (req, _res, _error, { err: _err, ...value }) => ({
    ...value,
    req,
  }),
  customLogLevel: (req, res, error) => {
    if (error || res.statusCode >= 500) return 'error';
    return req.url === '/ping' ? 'debug' : 'info';
  },
  serializers: {
    // the matched route only, so ids, query strings and headers stay out of the logs
    req: (req) => ({
      method: req.method,
      route: req.raw.route?.path ?? 'unmatched',
    }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});

export const requestContextMiddleware: RequestHandler = (req, res, next) => {
  httpLogger(req, res);
  requestContext.run({ requestId: String(req.id), logger: req.log }, next);
};

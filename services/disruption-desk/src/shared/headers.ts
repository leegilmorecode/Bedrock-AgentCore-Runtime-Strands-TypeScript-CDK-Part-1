import type { RequestHandler } from 'express';

const securityHeaders: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

export const securityHeadersMiddleware: RequestHandler = (_req, res, next) => {
  res.set(securityHeaders);
  next();
};

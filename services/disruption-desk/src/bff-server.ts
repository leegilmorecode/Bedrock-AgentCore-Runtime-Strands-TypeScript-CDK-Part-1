import { config } from '@config';
import { logger } from '@shared';
import { createBffApp } from './bff-app';

const httpEndpoint = config.get('httpEndpoint');
const separator = httpEndpoint.lastIndexOf(':');
const host = httpEndpoint.slice(0, separator);
const port = Number(httpEndpoint.slice(separator + 1));

createBffApp().listen(port, host, (error) => {
  if (error) {
    logger.error({ err: error }, 'failed to start the desk bff');
    process.exit(1);
  }
  logger.info({ host, port }, 'disruption desk bff listening');
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down');
  process.exit(0);
});

import { config } from '@config';
import { logger } from '@shared';
import { createAgentApp } from './agent-app';

const port = Number(config.get('port'));

createAgentApp().listen(port, '0.0.0.0', (error) => {
  if (error) {
    logger.error({ err: error }, 'failed to start the agent server');
    process.exit(1);
  }
  logger.info(
    { port, modelId: config.get('modelId') },
    'disruption desk agent listening',
  );
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down');
  process.exit(0);
});

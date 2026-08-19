// server/server.ts
import app from './src/app';
import { config } from './src/config/env';
import { logger } from './src/utils/logger';

app.listen(config.port, () => {
  logger.info(`Invoice Backend Server running at http://localhost:${config.port}`);
  logger.info(`Environment: ${config.env}`);
});
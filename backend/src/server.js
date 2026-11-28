import app from './app.js';
import env, { validateRequiredEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import logger from './utils/logger.js';

async function startServer() {
  validateRequiredEnv();
  await connectDB();

  app.listen(env.port, () => {
    logger.info(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
  });
}

startServer().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});

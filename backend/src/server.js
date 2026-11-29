import mongoose from 'mongoose';
import app from './app.js';
import env, { validateRequiredEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import logger from './utils/logger.js';

let server;

async function startServer() {
  validateRequiredEnv();
  await connectDB();

  // Bind explicitly to 0.0.0.0 so Render's reverse proxy detects the open port immediately
  server = app.listen(env.port, '0.0.0.0', () => {
    logger.info(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
  });

  // Tune keep-alive timeouts above Render's load balancer defaults to prevent 502 resets
  server.keepAliveTimeout = 120000;
  server.headersTimeout = 125000;
}

async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      try {
        await mongoose.connection.close();
        logger.info('MongoDB connection closed.');
        process.exit(0);
      } catch (err) {
        logger.error('Error closing MongoDB connection', err);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  shutdown('uncaughtException');
});

startServer().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
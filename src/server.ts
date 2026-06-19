import http from 'http';
import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { connectDatabase, disconnectDatabase } from './config/prisma';

let server: http.Server;

async function bootstrap() {
  try {
    // 1. Establish database connection
    await connectDatabase();

    // 2. Start Express HTTP Server listener
    server = app.listen(env.PORT, () => {
      logger.info(`🚀 Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error('Bootstrap initiation failed:', error);
    process.exit(1);
  }
}

// Exception handlers
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception detected! Shutting down...', error);
  gracefulShutdown(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection detected! Shutting down...', reason as Error);
  gracefulShutdown(1);
});

function gracefulShutdown(code: number = 0) {
  logger.info('Initiating graceful shutdown sequence...');

  if (server) {
    server.close(async () => {
      logger.info('HTTP server listener closed.');
      await disconnectDatabase();
      logger.info('Database client connections terminated.');
      process.exit(code);
    });
  } else {
    process.exit(code);
  }
}

// Intercept operating system termination signals
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal intercepted.');
  gracefulShutdown(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal intercepted.');
  gracefulShutdown(0);
});

bootstrap();

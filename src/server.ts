import type { Server } from 'http';
import { createApp } from './app';
import { appConfig } from './config';
import { logger } from './utils';

const app = createApp();

let server: Server | undefined;
let isShuttingDown = false;

const shutdown = (signal: string, exitCode = 0): void => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info({ signal }, 'Graceful shutdown initiated');

  if (!server) {
    process.exit(exitCode);
  }

  const forceExitTimer = setTimeout(() => {
    logger.error(
      { timeoutMs: appConfig.server.shutdownTimeoutMs },
      'Graceful shutdown timed out; forcing exit',
    );
    process.exit(1);
  }, appConfig.server.shutdownTimeoutMs);

  forceExitTimer.unref();

  server.close((err) => {
    clearTimeout(forceExitTimer);

    if (err) {
      logger.error({ err }, 'Error while closing HTTP server');
      process.exit(1);
    }

    logger.info('HTTP server closed cleanly');
    process.exit(exitCode);
  });
};

const startServer = (): void => {
  server = app.listen(appConfig.server.port, appConfig.server.host, () => {
    logger.info(
      {
        app: appConfig.app.name,
        version: appConfig.app.version,
        environment: appConfig.nodeEnv,
        host: appConfig.server.host,
        port: appConfig.server.port,
      },
      'Server is listening',
    );
  });

  server.requestTimeout = appConfig.server.requestTimeoutMs;
  server.keepAliveTimeout = appConfig.server.keepAliveTimeoutMs;
  server.headersTimeout = appConfig.server.headersTimeoutMs;

  server.on('error', (err) => {
    logger.fatal({ err }, 'HTTP server failed to start');
    process.exit(1);
  });
};

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Unhandled promise rejection');
  shutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  shutdown('uncaughtException', 1);
});

startServer();

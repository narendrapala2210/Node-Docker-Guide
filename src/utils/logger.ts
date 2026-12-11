import pino, { type LoggerOptions } from 'pino';
import { appConfig } from '../config';

const loggerOptions: LoggerOptions = {
  name: appConfig.app.name,
  level: appConfig.logging.level,
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
    censor: '[REDACTED]',
  },
  ...(appConfig.logging.pretty && !appConfig.isProduction
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }
    : {}),
};

export const logger = pino(loggerOptions);

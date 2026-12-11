import type { Request, Response } from 'express';
import pinoHttp from 'pino-http';
import { appConfig } from '../config';
import { logger } from '../utils';

export const httpLogger = pinoHttp({
  logger,
  autoLogging: !appConfig.isTest,
  genReqId: (_req, res) => (res as Response).locals.requestId as string,
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) {
      return 'error';
    }
    if (res.statusCode >= 400) {
      return 'warn';
    }
    return 'info';
  },
  customSuccessMessage: (req: Request, res: Response) =>
    `${req.method} ${req.originalUrl} completed with ${res.statusCode}`,
  customErrorMessage: (req: Request, res: Response, err: Error) =>
    `${req.method} ${req.originalUrl} failed with ${res.statusCode}: ${err.message}`,
});

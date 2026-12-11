import type { Request, Response } from 'express';
import { appConfig } from '../config';
import type { HealthStatus } from '../types';
import { sendSuccess } from '../utils';

export const getHealth = (_req: Request, res: Response): void => {
  const data: HealthStatus = {
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: appConfig.nodeEnv,
    version: appConfig.app.version,
  };

  sendSuccess(res, data, 'Service is healthy');
};

import type { Request, Response } from 'express';
import { appConfig } from '../config';
import type { RootInfo } from '../types';
import { sendSuccess } from '../utils';

export const getRoot = (_req: Request, res: Response): void => {
  const data: RootInfo = {
    name: appConfig.app.name,
    version: appConfig.app.version,
    environment: appConfig.nodeEnv,
    timestamp: new Date().toISOString(),
  };

  sendSuccess(res, data, `${appConfig.app.name} is running`);
};

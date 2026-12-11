import compression from 'compression';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { appConfig } from './config';
import {
  errorHandler,
  httpLogger,
  notFoundHandler,
  rateLimiter,
  requestIdMiddleware,
} from './middlewares';
import { appRouter } from './routes';

export const createApp = (): Express => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', appConfig.server.trustProxy);

  app.use(requestIdMiddleware);
  app.use(httpLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: appConfig.cors.origins === '*' ? true : [...appConfig.cors.origins],
      credentials: appConfig.cors.credentials,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: appConfig.server.bodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: appConfig.server.bodyLimit }));
  app.use(rateLimiter);

  app.use(appRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

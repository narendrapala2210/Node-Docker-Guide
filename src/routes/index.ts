import { Router } from 'express';
import { featureModules } from '../modules';
import { healthRouter } from './health.route';
import { rootRouter } from './root.route';

const appRouter = Router();

appRouter.use('/', rootRouter);
appRouter.use('/health', healthRouter);

for (const featureModule of featureModules) {
  appRouter.use(featureModule.basePath, featureModule.router);
}

export { appRouter, healthRouter, rootRouter };

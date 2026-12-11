import { rateLimit } from 'express-rate-limit';
import { appConfig } from '../config';
import type { ApiErrorResponse } from '../types';

export const rateLimiter = rateLimit({
  windowMs: appConfig.rateLimit.windowMs,
  limit: appConfig.rateLimit.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => appConfig.isTest || req.path === '/health',
  handler: (_req, res) => {
    const requestId = res.locals.requestId as string | undefined;
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests, please try again later.',
      },
      ...(requestId ? { requestId } : {}),
    };
    res.status(429).json(payload);
  },
});

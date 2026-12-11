import type { NextFunction, Request, Response } from 'express';
import { appConfig } from '../config';
import type { ApiErrorResponse } from '../types';
import { AppError, logger } from '../utils';

const isMalformedJsonError = (err: unknown): err is SyntaxError & { status?: number } =>
  err instanceof SyntaxError && 'body' in err;

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const requestId = res.locals.requestId as string | undefined;

  if (err instanceof AppError) {
    if (!err.isOperational) {
      logger.error({ err, requestId, path: req.originalUrl, method: req.method }, err.message);
    }

    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
      ...(requestId ? { requestId } : {}),
    };

    res.status(err.statusCode).json(payload);
    return;
  }

  if (isMalformedJsonError(err)) {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
      ...(requestId ? { requestId } : {}),
    };

    res.status(err.status ?? 400).json(payload);
    return;
  }

  logger.error(
    { err, requestId, path: req.originalUrl, method: req.method },
    'Unhandled application error',
  );

  const message =
    !appConfig.isProduction && err instanceof Error ? err.message : 'Internal server error';

  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message,
    },
    ...(requestId ? { requestId } : {}),
  };

  res.status(500).json(payload);
};

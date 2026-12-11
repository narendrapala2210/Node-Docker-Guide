import { randomUUID } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID_HEADER = 'x-request-id';
const MAX_REQUEST_ID_LENGTH = 128;

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const incomingHeader = req.headers[REQUEST_ID_HEADER];
  const incomingId =
    typeof incomingHeader === 'string' &&
    incomingHeader.trim().length > 0 &&
    incomingHeader.trim().length <= MAX_REQUEST_ID_LENGTH
      ? incomingHeader.trim()
      : undefined;

  const requestId = incomingId ?? randomUUID();

  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
};

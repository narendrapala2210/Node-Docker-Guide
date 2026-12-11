import type { Response } from 'express';
import type { ApiSuccessResponse } from '../types';

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200,
): Response<ApiSuccessResponse<T>> => {
  const requestId = res.locals.requestId as string | undefined;

  const payload: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(requestId ? { requestId } : {}),
  };

  return res.status(statusCode).json(payload);
};

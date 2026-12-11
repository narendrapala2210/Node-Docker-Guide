import type { Router } from 'express';

export type NodeEnv = 'development' | 'production' | 'test';

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  requestId?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId?: string;
}

export interface RootInfo {
  name: string;
  version: string;
  environment: NodeEnv;
  timestamp: string;
}

export interface HealthStatus {
  status: 'ok';
  uptime: number;
  timestamp: string;
  environment: NodeEnv;
  version: string;
}

export interface FeatureModule {
  name: string;
  basePath: string;
  router: Router;
}

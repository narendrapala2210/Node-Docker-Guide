import dotenv from 'dotenv';
import { z } from 'zod';
import type { NodeEnv } from '../types';

dotenv.config();

const parseBooleanEnv = (defaultValue: boolean) =>
  z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0', ''])])
    .optional()
    .transform((val) => {
      if (val === undefined || val === '') {
        return defaultValue;
      }
      if (typeof val === 'boolean') {
        return val;
      }
      return val === 'true' || val === '1';
    });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_NAME: z.string().trim().min(1).default('node-docker-guide'),
  APP_VERSION: z.string().trim().min(1).default('1.0.0'),

  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  TRUST_PROXY: parseBooleanEnv(false),
  BODY_LIMIT: z.string().trim().min(1).default('1mb'),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).default(30000),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).default(10000),
  KEEP_ALIVE_TIMEOUT_MS: z.coerce.number().int().min(1000).default(65000),
  HEADERS_TIMEOUT_MS: z.coerce.number().int().min(1000).default(66000),

  CORS_ORIGINS: z.string().trim().min(1).default('*'),
  CORS_CREDENTIALS: parseBooleanEnv(false),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(100),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .optional(),
  LOG_PRETTY: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0', ''])])
    .optional(),
});

const parseCorsOrigins = (rawOrigins: string): '*' | string[] => {
  if (rawOrigins === '*') {
    return '*';
  }

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : '*';
};

const parseLogPretty = (
  rawPretty: boolean | 'true' | 'false' | '1' | '0' | '' | undefined,
  nodeEnv: NodeEnv,
): boolean => {
  if (rawPretty === undefined || rawPretty === '') {
    return nodeEnv === 'development';
  }
  if (typeof rawPretty === 'boolean') {
    return rawPretty;
  }
  return rawPretty === 'true' || rawPretty === '1';
};

export interface AppConfig {
  readonly nodeEnv: NodeEnv;
  readonly isProduction: boolean;
  readonly isDevelopment: boolean;
  readonly isTest: boolean;
  readonly app: {
    readonly name: string;
    readonly version: string;
  };
  readonly server: {
    readonly host: string;
    readonly port: number;
    readonly trustProxy: boolean;
    readonly bodyLimit: string;
    readonly requestTimeoutMs: number;
    readonly shutdownTimeoutMs: number;
    readonly keepAliveTimeoutMs: number;
    readonly headersTimeoutMs: number;
  };
  readonly cors: {
    readonly origins: '*' | readonly string[];
    readonly credentials: boolean;
  };
  readonly rateLimit: {
    readonly windowMs: number;
    readonly maxRequests: number;
  };
  readonly logging: {
    readonly level: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
    readonly pretty: boolean;
  };
}

export const loadAppConfig = (env: NodeJS.ProcessEnv = process.env): AppConfig => {
  const parsed = envSchema.safeParse(env);

  if (!parsed.success) {
    const formattedErrors = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formattedErrors}`);
  }

  const data = parsed.data;
  const nodeEnv: NodeEnv = data.NODE_ENV;
  const defaultLogLevel = nodeEnv === 'test' ? 'silent' : 'info';

  return Object.freeze({
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isDevelopment: nodeEnv === 'development',
    isTest: nodeEnv === 'test',
    app: Object.freeze({
      name: data.APP_NAME,
      version: data.APP_VERSION,
    }),
    server: Object.freeze({
      host: data.HOST,
      port: data.PORT,
      trustProxy: data.TRUST_PROXY,
      bodyLimit: data.BODY_LIMIT,
      requestTimeoutMs: data.REQUEST_TIMEOUT_MS,
      shutdownTimeoutMs: data.SHUTDOWN_TIMEOUT_MS,
      keepAliveTimeoutMs: data.KEEP_ALIVE_TIMEOUT_MS,
      headersTimeoutMs: data.HEADERS_TIMEOUT_MS,
    }),
    cors: Object.freeze({
      origins: parseCorsOrigins(data.CORS_ORIGINS),
      credentials: data.CORS_CREDENTIALS,
    }),
    rateLimit: Object.freeze({
      windowMs: data.RATE_LIMIT_WINDOW_MS,
      maxRequests: data.RATE_LIMIT_MAX_REQUESTS,
    }),
    logging: Object.freeze({
      level: data.LOG_LEVEL ?? defaultLogLevel,
      pretty: parseLogPretty(data.LOG_PRETTY, nodeEnv),
    }),
  });
};

export const appConfig: AppConfig = loadAppConfig();

import { describe, expect, it } from 'vitest';
import { loadAppConfig } from '../src/config';

describe('app.config', () => {
  it('loads default values when environment variables are omitted', () => {
    const config = loadAppConfig({});

    expect(config.nodeEnv).toBe('development');
    expect(config.isDevelopment).toBe(true);
    expect(config.isProduction).toBe(false);
    expect(config.app.name).toBe('node-docker-guide');
    expect(config.server.port).toBe(3000);
    expect(config.server.trustProxy).toBe(false);
    expect(config.cors.origins).toBe('*');
    expect(config.logging.pretty).toBe(true);
  });

  it('parses custom environment variables accurately', () => {
    const config = loadAppConfig({
      NODE_ENV: 'production',
      APP_NAME: 'custom-service',
      APP_VERSION: '2.1.0',
      HOST: '127.0.0.1',
      PORT: '8080',
      TRUST_PROXY: 'true',
      CORS_ORIGINS: 'https://example.com, https://api.example.com',
      CORS_CREDENTIALS: '1',
      LOG_LEVEL: 'warn',
      LOG_PRETTY: 'false',
    });

    expect(config.nodeEnv).toBe('production');
    expect(config.isProduction).toBe(true);
    expect(config.app.name).toBe('custom-service');
    expect(config.app.version).toBe('2.1.0');
    expect(config.server.host).toBe('127.0.0.1');
    expect(config.server.port).toBe(8080);
    expect(config.server.trustProxy).toBe(true);
    expect(config.cors.origins).toEqual(['https://example.com', 'https://api.example.com']);
    expect(config.cors.credentials).toBe(true);
    expect(config.logging.level).toBe('warn');
    expect(config.logging.pretty).toBe(false);
  });

  it('throws on invalid environment values', () => {
    expect(() => loadAppConfig({ PORT: 'not-a-number' })).toThrow(
      /Invalid environment configuration/,
    );
  });
});

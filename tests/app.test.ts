import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src';

describe('Application endpoints', () => {
  const app = createApp();

  it('GET / returns application metadata', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(200);
    expect(response.headers['x-request-id']).toBeDefined();
    expect(response.body).toMatchObject({
      success: true,
      data: {
        name: 'node-docker-guide',
        version: '1.0.0',
        environment: 'test',
      },
    });
    expect(typeof response.body.data.timestamp).toBe('string');
  });

  it('preserves incoming X-Request-Id header', async () => {
    const customRequestId = 'req-custom-12345';
    const response = await request(app).get('/health').set('X-Request-Id', customRequestId);

    expect(response.status).toBe(200);
    expect(response.headers['x-request-id']).toBe(customRequestId);
    expect(response.body.requestId).toBe(customRequestId);
  });

  it('GET /health returns health status', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: 'Service is healthy',
      data: {
        status: 'ok',
        environment: 'test',
        version: '1.0.0',
      },
    });
    expect(typeof response.body.data.uptime).toBe('number');
    expect(typeof response.body.data.timestamp).toBe('string');
  });

  it('returns 404 for any route other than root and health', async () => {
    const response = await request(app).get('/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'NOT_FOUND',
      },
    });
  });

  it('returns 400 on malformed JSON payload', async () => {
    const response = await request(app)
      .post('/')
      .set('Content-Type', 'application/json')
      .send('{"invalid": json');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'INVALID_JSON',
      },
    });
  });
});

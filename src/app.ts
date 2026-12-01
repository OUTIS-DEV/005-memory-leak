import express, { type NextFunction, type Request, type Response } from 'express';
import { startAuditLog } from './audit.js';
import { config } from './config.js';
import { countRequest, diagnosticsRouter } from './diagnostics/routes.js';
import { logger } from './logger.js';
import { notificationsRouter } from './notifications/routes.js';

export function createApp() {
  startAuditLog();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use((request, response, next) => {
    countRequest();
    if (config.logRequests) {
      const started = process.hrtime.bigint();
      response.on('finish', () => {
        const ms = Number(process.hrtime.bigint() - started) / 1e6;
        logger.info('request', { method: request.method, path: request.path, status: response.statusCode, ms: Math.round(ms * 10) / 10 });
      });
    }
    next();
  });

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });
  app.use('/api', diagnosticsRouter);
  app.use('/api', notificationsRouter);

  app.use((_request, response) => {
    response.status(404).json({ error: 'Not found' });
  });
  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    logger.error('unhandled error', { error: error instanceof Error ? error.message : String(error) });
    response.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

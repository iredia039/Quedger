/**
 * Health-check endpoint: GET /health
 *
 * Returns the application status and basic service availability.
 * Does NOT require authentication — it is safe to expose publicly.
 * Does NOT include any sensitive information (no DB URL, no config, no secrets).
 */

import { Router, Request, Response, IRouter } from 'express';
import { checkDatabaseHealth } from '../db/pool.js';
import { APP_VERSION } from '@quedger/shared';
import type { ApiSuccess, HealthCheckData } from '@quedger/shared';

export const healthRouter: IRouter = Router();

healthRouter.get('/', async (_req: Request, res: Response) => {
  const dbStatus = await checkDatabaseHealth();

  const data: HealthCheckData = {
    status: dbStatus === 'ok' ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    version: APP_VERSION,
    services: {
      database: dbStatus,
    },
  };

  const body: ApiSuccess<HealthCheckData> = { ok: true, data };

  // This is the deployment readiness check: report database failure as a 503
  // so the platform does not route application traffic to an unusable instance.
  res.status(dbStatus === 'ok' ? 200 : 503).json(body);
});

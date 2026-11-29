import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getConfig } from './config/env.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createCatalogsRouter } from './routes/catalogs.routes.js';
import { createStudentsRouter } from './routes/students.routes.js';
import { createCoachRouter } from './routes/coach.routes.js';
import { createLegalRouter } from './routes/legal.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createErrorHandler } from './middleware/errorHandler.js';

export function createApp({ db }) {
  const config = getConfig();
  const app = express();

  const baseOrigins = config.corsOrigin === '*'
    ? true
    : config.corsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);

  const allowedOrigins = Array.isArray(baseOrigins)
    ? [...new Set([...baseOrigins, config.netlifySiteUrl, config.netlifyDeployPrimeUrl].filter(Boolean))]
    : true;

  const isDev = config.nodeEnv !== 'production';
  const devLanRegex = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/;

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins === true || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        if (isDev && devLanRegex.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      await db.query('SELECT 1 AS ok');
      res.json({
        status: 'ok',
        service: 'entrenhabitos-api',
        dbEngine: db.engine || 'postgres',
        timestampUtc: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/catalogs', createCatalogsRouter(db));
  app.use('/api/students', createStudentsRouter(db));
  app.use('/api/coach', createCoachRouter(db));
  app.use('/api/legal', createLegalRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint no encontrado'
      }
    });
  });

  app.use(createErrorHandler(db));
  return app;
}

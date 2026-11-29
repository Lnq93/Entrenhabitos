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
import { createWebAuthnRouter } from './routes/webauthn.routes.js';
import { createPushRouter } from './routes/push.routes.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';

export function createApp({ db, rateLimits = {} }) {
  const config = getConfig();
  const app = express();
  app.disable('x-powered-by');

  const rl = {
    windowMs: rateLimits.windowMs ?? 15 * 60_000,
    globalWindowMs: rateLimits.globalWindowMs ?? 60_000,
    globalMax: rateLimits.globalMax ?? 300,
    loginMax: rateLimits.loginMax ?? 15,
    registerMax: rateLimits.registerMax ?? 10,
    publicLegalMax: rateLimits.publicLegalMax ?? 10
  };

  const globalApiLimiter = createRateLimiter({
    windowMs: rl.globalWindowMs,
    max: rl.globalMax,
    keyPrefix: 'global_api',
    message: 'Limite de solicitudes excedido temporalmente. Intenta en un minuto.'
  });
  const loginLimiter = createRateLimiter({
    windowMs: rl.windowMs,
    max: rl.loginMax,
    keyPrefix: 'auth_login',
    message: 'Demasiados intentos de inicio de sesion. Espera unos minutos antes de reintentar.'
  });
  const registerLimiter = createRateLimiter({
    windowMs: rl.windowMs,
    max: rl.registerMax,
    keyPrefix: 'auth_register',
    message: 'Demasiados registros recientes desde esta conexion. Intenta mas tarde.'
  });
  const publicLegalLimiter = createRateLimiter({
    windowMs: rl.windowMs,
    max: rl.publicLegalMax,
    keyPrefix: 'legal_public',
    message: 'Demasiadas solicitudes enviadas. Intenta nuevamente en unos minutos.'
  });

  const baseOrigins = config.corsOrigin === '*'
    ? true
    : config.corsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);

  const allowedOrigins = Array.isArray(baseOrigins)
    ? [...new Set([...baseOrigins, config.netlifySiteUrl, config.netlifyDeployPrimeUrl].filter(Boolean))]
    : true;

  const isDev = config.nodeEnv !== 'production';
  const devLanRegex = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/;

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"]
        }
      },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'no-referrer' }
    })
  );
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
  app.use('/api', globalApiLimiter);
  app.use(express.json({ limit: '100kb' }));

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

  app.post('/api/auth/login', loginLimiter);
  app.post('/api/auth/register', registerLimiter);
  app.post('/api/auth/forgot-password', loginLimiter);
  app.post('/api/auth/reset-password', loginLimiter);
  app.post('/api/auth/verify-email', loginLimiter);
  app.post('/api/auth/webauthn/login/options', loginLimiter);
  app.post('/api/auth/webauthn/login/verify', loginLimiter);
  app.post('/api/legal/arrepentimiento', publicLegalLimiter);

  app.use('/api/auth/webauthn', createWebAuthnRouter(db));
  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/push', createPushRouter(db));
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

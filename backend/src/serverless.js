import serverless from 'serverless-http';
import { getConfig } from './config/env.js';
import { createPgDb } from './db/pool.js';
import { createApp } from './app.js';

let cachedHandler = null;

function getOrCreateHandler() {
  if (cachedHandler) return cachedHandler;

  const config = getConfig();
  const db = createPgDb(config.databaseUrl, {
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000
  });
  const app = createApp({ db });
  cachedHandler = serverless(app);
  return cachedHandler;
}

function normalizeApiPath(rawPath = '/') {
  if (rawPath.startsWith('/.netlify/functions/api')) {
    const rest = rawPath.slice('/.netlify/functions/api'.length);
    return rest ? `/api${rest.startsWith('/') ? rest : `/${rest}`}` : '/api';
  }
  if (!rawPath.startsWith('/api')) {
    return `/api${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
  }
  return rawPath;
}

export async function handler(event = {}, context = {}) {
  if (context && typeof context === 'object') {
    context.callbackWaitsForEmptyEventLoop = false;
  }

  const normalizedEvent = { ...event };
  if (typeof normalizedEvent.path === 'string') {
    normalizedEvent.path = normalizeApiPath(normalizedEvent.path);
  }
  if (typeof normalizedEvent.rawPath === 'string') {
    normalizedEvent.rawPath = normalizeApiPath(normalizedEvent.rawPath);
  }
  if (normalizedEvent.requestContext?.http?.path) {
    normalizedEvent.requestContext = {
      ...normalizedEvent.requestContext,
      http: {
        ...normalizedEvent.requestContext.http,
        path: normalizeApiPath(normalizedEvent.requestContext.http.path)
      }
    };
  }

  const fn = getOrCreateHandler();
  return fn(normalizedEvent, context);
}

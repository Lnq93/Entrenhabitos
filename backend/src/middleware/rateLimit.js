import { AppError } from '../utils/errors.js';
import { getRequestClientInfo } from '../services/auditService.js';

/**
 * Limitador de tasa en memoria con ventana fija para mitigar fuerza bruta y abuso de endpoints.
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 100,
  keyPrefix = 'api',
  message = 'Demasiadas solicitudes en poco tiempo. Espera unos segundos e intenta nuevamente.',
  keyGenerator = null
} = {}) {
  const hits = new Map();
  let lastSweep = Date.now();

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    if (hits.size > 1000 && now - lastSweep >= windowMs) {
      for (const [k, entry] of hits.entries()) {
        if (entry.resetAt <= now) hits.delete(k);
      }
      lastSweep = now;
    }

    const { ipOrigen } = getRequestClientInfo(req);
    const actorKey = typeof keyGenerator === 'function' ? keyGenerator(req, ipOrigen) : ipOrigen || 'unknown';
    const storeKey = `${keyPrefix}:${actorKey}`;

    let current = hits.get(storeKey);
    if (!current || current.resetAt <= now) {
      current = { count: 0, resetAt: now + windowMs };
      hits.set(storeKey, current);
    }

    current.count += 1;
    const remaining = Math.max(0, max - current.count);
    const resetSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(current.resetAt / 1000)));

    if (current.count > max) {
      res.setHeader('Retry-After', String(resetSec));
      return next(new AppError(429, 'RATE_LIMITED', message));
    }

    return next();
  };
}

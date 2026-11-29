import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { getRequestClientInfo, recordSecurityEvent } from '../services/auditService.js';

function mapAuditClassification(err, statusCode) {
  if (err instanceof AppError) {
    if (err.code === 'INVALID_CREDENTIALS') {
      return { nivel: 'WARN', codigoEvento: 'LOGIN_FAILED' };
    }
    if (statusCode === 401) {
      return { nivel: 'WARN', codigoEvento: 'UNAUTHORIZED_ACCESS' };
    }
    if (statusCode === 403) {
      return { nivel: 'WARN', codigoEvento: 'RBAC_FORBIDDEN' };
    }
    if (statusCode === 429) {
      return { nivel: 'WARN', codigoEvento: 'RATE_LIMITED' };
    }
  }
  if (statusCode === 429) {
    return { nivel: 'WARN', codigoEvento: 'RATE_LIMITED' };
  }
  if (statusCode === 413) {
    return { nivel: 'WARN', codigoEvento: 'PAYLOAD_TOO_LARGE' };
  }
  if (statusCode >= 500) {
    return { nivel: 'ERROR', codigoEvento: 'INTERNAL_ERROR' };
  }
  return null;
}

export function createErrorHandler(db = null) {
  return async function errorHandlerMiddleware(err, req, res, _next) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos de entrada invalidos',
          details: err.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message
          }))
        }
      });
    }

    let statusCode = 500;
    let payload;

    if (err instanceof AppError) {
      statusCode = err.statusCode;
      payload = {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {})
        }
      };
    } else if (err && typeof err.code === 'string' && err.code === '23505') {
      statusCode = 409;
      payload = {
        error: {
          code: 'DUPLICATE_RECORD',
          message: 'Ya existe un registro con ese identificador o correo'
        }
      };
    } else if (
      err &&
      typeof err.code === 'string' &&
      (err.code === '23503' || err.code === '23514' || err.code === '22P02')
    ) {
      const isProd = process.env.NODE_ENV === 'production';
      statusCode = 400;
      payload = {
        error: {
          code: 'DATABASE_CONSTRAINT_ERROR',
          message: 'La operacion incumple una restriccion de integridad de los datos',
          ...(isProd ? {} : { details: err.detail || err.message })
        }
      };
    } else if (err?.type === 'entity.too.large' || err?.status === 413) {
      statusCode = 413;
      payload = {
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'El cuerpo de la solicitud supera el tamano maximo permitido'
        }
      };
    } else {
      const isProd = process.env.NODE_ENV === 'production';
      statusCode = Number(err?.statusCode || err?.status || 500);
      if (statusCode < 400 || statusCode > 599) statusCode = 500;
      payload = {
        error: {
          code: 'INTERNAL_ERROR',
          message:
            statusCode >= 500 && isProd
              ? 'Error interno del servidor'
              : err?.message || 'Error interno del servidor'
        }
      };
    }

    const auditMeta = mapAuditClassification(err, statusCode);
    if (db && auditMeta) {
      const { ipOrigen, userAgent } = getRequestClientInfo(req);
      await recordSecurityEvent(db, {
        nivel: auditMeta.nivel,
        codigoEvento: auditMeta.codigoEvento,
        metodo: req?.method || 'GET',
        ruta: req?.originalUrl || req?.url || '/',
        statusHttp: statusCode,
        usuarioId: req?.user?.id || null,
        rolActor: req?.user?.rol || null,
        ipOrigen,
        userAgent,
        detalle: payload?.error?.message || err?.message || auditMeta.codigoEvento
      });
    }

    return res.status(statusCode).json(payload);
  };
}

export const errorHandler = createErrorHandler(null);

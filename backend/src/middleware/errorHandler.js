import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, _req, res, _next) {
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

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {})
      }
    });
  }

  // Mapeo limpio de restricciones PostgreSQL
  if (err && typeof err.code === 'string') {
    if (err.code === '23505') {
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_RECORD',
          message: 'Ya existe un registro con ese identificador o correo'
        }
      });
    }
    if (err.code === '23503' || err.code === '23514' || err.code === '22P02') {
      return res.status(400).json({
        error: {
          code: 'DATABASE_CONSTRAINT_ERROR',
          message: 'La operacion incumple una restriccion de integridad de los datos',
          details: err.detail || err.message
        }
      });
    }
  }

  const isProd = process.env.NODE_ENV === 'production';
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: isProd ? 'Error interno del servidor' : err?.message || 'Error interno del servidor'
    }
  });
}

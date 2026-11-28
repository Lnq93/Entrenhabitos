import jwt from 'jsonwebtoken';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function signToken(user) {
  const { jwtSecret } = getConfig();
  return jwt.sign(
    {
      sub: user.id,
      codigoExterno: user.codigo_externo,
      rol: user.rol,
      nombre: user.nombre,
      email: user.email
    },
    jwtSecret,
    { expiresIn: '7d' }
  );
}

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Token de autenticacion requerido'));
  }
  const token = header.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Token de autenticacion vacio'));
  }

  try {
    const { jwtSecret } = getConfig();
    const payload = jwt.verify(token, jwtSecret);
    req.user = {
      id: Number(payload.sub),
      codigoExterno: payload.codigoExterno,
      rol: payload.rol,
      nombre: payload.nombre,
      email: payload.email
    };
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Token invalido o expirado'));
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'No autenticado'));
    }
    if (!roles.includes(req.user.rol)) {
      return next(new AppError(403, 'FORBIDDEN', 'No tienes permisos para acceder a este recurso'));
    }
    return next();
  };
}

/**
 * Resuelve el alumno destino por id numerico o codigo_externo y valida acceso RBAC.
 */
export function requireStudentAccess(db) {
  return async (req, _res, next) => {
    try {
      const rawParam = String(req.params.studentId || '').trim();
      if (!rawParam) {
        return next(new AppError(400, 'INVALID_STUDENT_ID', 'Identificador de alumno requerido'));
      }

      const isNumeric = /^\d+$/.test(rawParam);
      const result = isNumeric
        ? await db.query(
            `SELECT id, codigo_externo, nombre, email, rol, edad, profesion, avatar, coach_asignado_id, es_demo, activo
             FROM usuarios
             WHERE id = $1 AND rol = 'ALUMNO' AND activo = TRUE`,
            [Number(rawParam)]
          )
        : await db.query(
            `SELECT id, codigo_externo, nombre, email, rol, edad, profesion, avatar, coach_asignado_id, es_demo, activo
             FROM usuarios
             WHERE codigo_externo = $1 AND rol = 'ALUMNO' AND activo = TRUE`,
            [rawParam]
          );

      const student = result.rows[0];
      if (!student) {
        return next(new AppError(404, 'STUDENT_NOT_FOUND', `Alumno "${rawParam}" no encontrado`));
      }

      const actor = req.user;
      if (!actor) {
        return next(new AppError(401, 'UNAUTHORIZED', 'No autenticado'));
      }

      const isSelf = actor.rol === 'ALUMNO' && actor.id === student.id;
      const isAssignedCoach =
        actor.rol === 'COACH' &&
        (student.coach_asignado_id === null || Number(student.coach_asignado_id) === actor.id);
      const isAdmin = actor.rol === 'ADMIN';

      if (!isSelf && !isAssignedCoach && !isAdmin) {
        return next(new AppError(403, 'FORBIDDEN', 'No tienes acceso al expediente de este alumno'));
      }

      req.targetStudent = student;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

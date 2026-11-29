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
      email: user.email,
      tv: Number(user.token_version ?? 1)
    },
    jwtSecret,
    { algorithm: 'HS256', expiresIn: '7d' }
  );
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token de autenticacion requerido');
  }
  const token = header.slice(7).trim();
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token de autenticacion vacio');
  }
  return token;
}

function verifyJwtPayload(token) {
  const { jwtSecret } = getConfig();
  try {
    return jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Token invalido o expirado');
  }
}

/**
 * Middleware de autenticacion con verificacion de algoritmo HS256 y revocacion en tiempo real contra DB.
 */
export function createRequireAuth(db) {
  return async (req, _res, next) => {
    let payload;
    try {
      const token = extractBearerToken(req);
      payload = verifyJwtPayload(token);
    } catch (err) {
      return next(err);
    }

    const userId = Number(payload?.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Token invalido o expirado'));
    }

    try {
      const { rows } = await db.query(
        `SELECT id, codigo_externo, nombre, email, rol, activo, token_version
         FROM usuarios
         WHERE id = $1`,
        [userId]
      );
      const user = rows[0];
      if (!user || !user.activo) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Sesion invalida o cuenta inactiva'));
      }
      const tokenVersion = Number(payload?.tv ?? 1);
      if (Number(user.token_version ?? 1) !== tokenVersion) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Sesion revocada. Inicia sesion nuevamente'));
      }

      req.user = {
        id: Number(user.id),
        codigoExterno: user.codigo_externo,
        rol: user.rol,
        nombre: user.nombre,
        email: user.email,
        tokenVersion: Number(user.token_version ?? 1)
      };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    const payload = verifyJwtPayload(token);
    const userId = Number(payload?.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Token invalido o expirado'));
    }
    req.user = {
      id: userId,
      codigoExterno: payload.codigoExterno,
      rol: payload.rol,
      nombre: payload.nombre,
      email: payload.email,
      tokenVersion: Number(payload?.tv ?? 1)
    };
    return next();
  } catch (err) {
    return next(err);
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
 * Resuelve el alumno destino por id numerico o codigo_externo y valida aislamiento multi-tenant estricto.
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
        student.coach_asignado_id !== null &&
        Number(student.coach_asignado_id) === actor.id;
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

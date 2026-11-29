import crypto from 'node:crypto';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../middleware/auth.js';
import { recordRegistrationConsent } from './legalService.js';
import { recordSecurityEvent } from './auditService.js';

// Hash precalculado para igualar tiempos scrypt cuando el correo no existe
const DUMMY_PASSWORD_HASH = hashPassword('entrenhabitos_timing_shield_dummy_secret_2026');

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    codigoExterno: row.codigo_externo,
    nombre: row.nombre,
    email: row.email,
    rol: row.rol,
    edad: row.edad,
    profesion: row.profesion,
    avatar: row.avatar,
    coachAsignadoId: row.coach_asignado_id,
    esDemo: Boolean(row.es_demo)
  };
}

export async function listDemoAccounts(db) {
  if (!getConfig().enableDemoMode) {
    throw new AppError(403, 'DEMO_MODE_DISABLED', 'El modo demostracion esta deshabilitado en este entorno');
  }

  const { rows } = await db.query(
    `SELECT u.id, u.codigo_externo, u.nombre, u.email, u.rol, u.edad, u.profesion, u.avatar,
            u.coach_asignado_id, u.es_demo, p.arquetipo_nombre, p.alerta_riesgo, p.score_adherencia
     FROM usuarios u
     LEFT JOIN perfiles_adherencia p ON p.usuario_id = u.id
     WHERE u.es_demo = TRUE AND u.activo = TRUE AND u.rol != 'ADMIN'
     ORDER BY CASE WHEN u.rol = 'COACH' THEN 0 ELSE 1 END, u.id ASC`
  );

  return rows.map((row) => ({
    ...sanitizeUser(row),
    arquetipoNombre: row.arquetipo_nombre || (row.rol === 'COACH' ? 'Neuropsicologo & Coach 1-a-1' : null),
    alertaRiesgo: row.alerta_riesgo || null,
    scoreAdherencia: row.score_adherencia !== null && row.score_adherencia !== undefined
      ? Number(row.score_adherencia)
      : null
  }));
}

export async function loginWithDemoAccount(db, identifier) {
  if (!getConfig().enableDemoMode) {
    throw new AppError(403, 'DEMO_MODE_DISABLED', 'El modo demostracion esta deshabilitado en este entorno');
  }

  const cleanId = String(identifier || '').trim();
  if (!cleanId) {
    throw new AppError(400, 'DEMO_IDENTIFIER_REQUIRED', 'Debes indicar codigoExterno o id de usuario demo');
  }

  const isNumeric = /^\d+$/.test(cleanId);
  const { rows } = isNumeric
    ? await db.query(
        `SELECT * FROM usuarios WHERE id = $1 AND es_demo = TRUE AND activo = TRUE AND rol != 'ADMIN'`,
        [Number(cleanId)]
      )
    : await db.query(
        `SELECT * FROM usuarios WHERE codigo_externo = $1 AND es_demo = TRUE AND activo = TRUE AND rol != 'ADMIN'`,
        [cleanId]
      );

  const user = rows[0];
  if (!user) {
    throw new AppError(404, 'DEMO_ACCOUNT_NOT_FOUND', `Cuenta demo "${cleanId}" no encontrada`);
  }

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

export async function loginWithCredentials(db, { email, password }, clientMeta = {}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const { rows } = await db.query(
    `SELECT * FROM usuarios WHERE LOWER(email) = $1 AND activo = TRUE`,
    [normalizedEmail]
  );

  const user = rows[0];
  if (!user) {
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contrasena incorrectos');
  }
  if (!verifyPassword(password, user.password_hash)) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contrasena incorrectos');
  }

  if (user.rol === 'ADMIN') {
    await recordSecurityEvent(db, {
      nivel: 'INFO',
      codigoEvento: 'ADMIN_LOGIN',
      metodo: 'POST',
      ruta: '/api/auth/login',
      statusHttp: 200,
      usuarioId: user.id,
      rolActor: 'ADMIN',
      ipOrigen: clientMeta.ipOrigen || null,
      userAgent: clientMeta.userAgent || null,
      detalle: 'Inicio de sesion exitoso en Torre de Control ADMIN'
    });
  }

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

export async function registerStudent(
  db,
  {
    nombre,
    email,
    password,
    edad = null,
    profesion = null,
    aceptoTerminos = false,
    aceptoDatosSensibles = false,
    aceptoComunicaciones = true
  },
  clientMeta = {}
) {
  if (aceptoTerminos !== true || aceptoDatosSensibles !== true) {
    throw new AppError(
      400,
      'LEGAL_CONSENT_REQUIRED',
      'Debes aceptar expresamente los Términos y otorgar consentimiento para Datos Sensibles y Transferencia Cloud (Ley 25.326).'
    );
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const cleanName = String(nombre).trim();

  const existing = await db.query(
    `SELECT id FROM usuarios WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );
  if (existing.rows.length > 0) {
    throw new AppError(409, 'EMAIL_IN_USE', 'Ya existe una cuenta registrada con ese correo');
  }

  const passwordHash = hashPassword(password);
  const codigoExterno = `alumno_${crypto.randomBytes(4).toString('hex')}`;

  const createdUser = await db.transaction(async (tx) => {
    const coachRes = await tx.query(
      `SELECT id FROM usuarios WHERE rol = 'COACH' AND activo = TRUE ORDER BY id ASC LIMIT 1`
    );
    const defaultCoachId = coachRes.rows[0]?.id || null;

    const userRes = await tx.query(
      `INSERT INTO usuarios (
         codigo_externo, nombre, email, password_hash, rol, edad, profesion, avatar, coach_asignado_id, es_demo, activo
       ) VALUES ($1, $2, $3, $4, 'ALUMNO', $5, $6, '🏋️', $7, FALSE, TRUE)
       RETURNING *`,
      [codigoExterno, cleanName, normalizedEmail, passwordHash, edad, profesion, defaultCoachId]
    );
    const user = userRes.rows[0];

    await tx.query(
      `INSERT INTO perfiles_adherencia (
         usuario_id, arquetipo_key, arquetipo_nombre, hipotesis_activa, frecuencia_objetivo_sem,
         alerta_riesgo, score_adherencia, tasa_salvataje_minima, mttr_dias, racha_actual_semanas, onboarding_completado
       ) VALUES ($1, 'PENDIENTE', 'Nuevo Ingreso / Evaluacion Pendiente',
         'Perfil nuevo listo para completar el Diagnostico Inicial.', 3, 'verde', 0.00, 0.00, 0.00, 0, FALSE)`,
      [user.id]
    );

    await recordRegistrationConsent(tx, user.id, {
      aceptoTerminos,
      aceptoDatosSensibles,
      aceptoTransferenciaIntl: aceptoDatosSensibles,
      aceptoComunicaciones,
      ipOrigen: clientMeta.ipOrigen || null,
      userAgent: clientMeta.userAgent || null
    });

    return user;
  });

  const token = signToken(createdUser);
  return { token, user: sanitizeUser(createdUser) };
}

export async function getCurrentUser(db, userId) {
  const { rows } = await db.query(
    `SELECT id, codigo_externo, nombre, email, rol, edad, profesion, avatar, coach_asignado_id, es_demo, activo
     FROM usuarios
     WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  if (!rows[0]) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  return sanitizeUser(rows[0]);
}

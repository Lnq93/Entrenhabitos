import crypto from 'node:crypto';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../middleware/auth.js';
import { recordRegistrationConsent } from './legalService.js';
import { recordSecurityEvent } from './auditService.js';
import { getEmailTransportStatus, sendTransactionalEmail } from './emailService.js';

// Hash precalculado para igualar tiempos scrypt cuando el correo no existe
const DUMMY_PASSWORD_HASH = hashPassword('entrenhabitos_timing_shield_dummy_secret_2026');

const PRESET_AVATAR_RE = /^preset:[a-z0-9_-]{2,40}$/;
const DATA_IMAGE_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/i;

export function validateAvatarUrl(rawUrl) {
  if (rawUrl === undefined) return undefined;
  if (rawUrl === null || String(rawUrl).trim() === '') return null;
  const val = String(rawUrl).trim();
  if (PRESET_AVATAR_RE.test(val)) {
    return val;
  }
  if (DATA_IMAGE_RE.test(val) && val.length <= 85000) {
    return val;
  }
  throw new AppError(
    400,
    'INVALID_AVATAR',
    'Avatar invalido: usa un avatar de la galeria o una imagen WebP/JPEG/PNG menor a 65 KB'
  );
}

export function sanitizeUser(row) {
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
    avatarUrl: row.avatar_url || null,
    temaUi: row.tema_ui || 'dark',
    emailVerificado: Boolean(row.email_verificado),
    coachAsignadoId: row.coach_asignado_id,
    esDemo: Boolean(row.es_demo)
  };
}

function sha256Hex(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

async function issueAuthTokenRecord(dbOrTx, userId, tipo, ttlMinutes) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256Hex(rawToken);
  await dbOrTx.query(
    `UPDATE tokens_autenticacion
     SET usado_en = NOW()
     WHERE usuario_id = $1 AND tipo = $2 AND usado_en IS NULL`,
    [userId, tipo]
  );
  await dbOrTx.query(
    `INSERT INTO tokens_autenticacion (usuario_id, tipo, token_hash, expira_en)
     VALUES ($1, $2, $3, NOW() + ($4 || ' minutes')::interval)`,
    [userId, tipo, tokenHash, String(ttlMinutes)]
  );
  return { rawToken, tokenHash };
}

export async function listDemoAccounts(db) {
  if (!getConfig().enableDemoMode) {
    throw new AppError(403, 'DEMO_MODE_DISABLED', 'El modo demostracion esta deshabilitado en este entorno');
  }

  const { rows } = await db.query(
    `SELECT u.id, u.codigo_externo, u.nombre, u.email, u.rol, u.edad, u.profesion,
            u.avatar, u.avatar_url, u.tema_ui, u.email_verificado,
            u.coach_asignado_id, u.es_demo, p.arquetipo_nombre, p.alerta_riesgo, p.score_adherencia
     FROM usuarios u
     LEFT JOIN perfiles_adherencia p ON p.usuario_id = u.id
     WHERE u.es_demo = TRUE AND u.activo = TRUE AND u.rol != 'ADMIN'
     ORDER BY CASE WHEN u.rol = 'COACH' THEN 0 ELSE 1 END, u.id ASC`
  );

  return rows.map((row) => ({
    ...sanitizeUser(row),
    arquetipoNombre: row.arquetipo_nombre || (row.rol === 'COACH' ? 'Coach 1-a-1' : null),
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

  const { createdUser, rawVerifyToken } = await db.transaction(async (tx) => {
    const coachRes = await tx.query(
      `SELECT id FROM usuarios WHERE rol = 'COACH' AND activo = TRUE ORDER BY id ASC LIMIT 1`
    );
    const defaultCoachId = coachRes.rows[0]?.id || null;

    const userRes = await tx.query(
      `INSERT INTO usuarios (
         codigo_externo, nombre, email, password_hash, rol, edad, profesion, avatar, avatar_url, coach_asignado_id, es_demo, activo
       ) VALUES ($1, $2, $3, $4, 'ALUMNO', $5, $6, '🏋️', 'preset:spark', $7, FALSE, TRUE)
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

    const issued = await issueAuthTokenRecord(tx, user.id, 'VERIFY_EMAIL', 24 * 60);
    return { createdUser: user, rawVerifyToken: issued.rawToken };
  });

  const config = getConfig();
  const verifyLink = `${config.publicAppUrl.replace(/\/+$/, '')}/?verify_token=${rawVerifyToken}`;
  await sendTransactionalEmail({
    to: normalizedEmail,
    subject: 'Confirmá tu correo en Entrenhábitos',
    text: `Hola ${cleanName}, confirmá tu correo abriendo este enlace (válido 24 h): ${verifyLink}`,
    html: `<p>Hola <strong>${cleanName}</strong>, confirmá tu correo abriendo este enlace (válido 24 h):</p><p><a href="${verifyLink}">Confirmar correo</a></p>`
  });

  const token = signToken(createdUser);
  return { token, user: sanitizeUser(createdUser) };
}

export async function getCurrentUser(db, userId) {
  const { rows } = await db.query(
    `SELECT id, codigo_externo, nombre, email, rol, edad, profesion,
            avatar, avatar_url, tema_ui, email_verificado, coach_asignado_id, es_demo, activo
     FROM usuarios
     WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  if (!rows[0]) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  return sanitizeUser(rows[0]);
}

export async function updateMyProfile(db, userId, payload) {
  const { rows: existingRows } = await db.query(
    `SELECT * FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const current = existingRows[0];
  if (!current) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  const nextNombre = payload.nombre !== undefined ? String(payload.nombre).trim() : current.nombre;
  if (!nextNombre || nextNombre.length < 2) {
    throw new AppError(400, 'INVALID_NAME', 'El nombre debe tener al menos 2 caracteres');
  }

  const nextEdad = payload.edad !== undefined ? payload.edad : current.edad;
  const nextProfesion = payload.profesion !== undefined
    ? (payload.profesion ? String(payload.profesion).trim().slice(0, 120) : null)
    : current.profesion;
  const nextAvatar = payload.avatar !== undefined
    ? (String(payload.avatar || '').trim().slice(0, 30) || '👤')
    : current.avatar;
  const validatedAvatarUrl = validateAvatarUrl(payload.avatarUrl);
  const nextAvatarUrl = validatedAvatarUrl !== undefined ? validatedAvatarUrl : current.avatar_url;
  const nextTema = payload.temaUi !== undefined ? payload.temaUi : (current.tema_ui || 'dark');

  const { rows } = await db.query(
    `UPDATE usuarios
     SET nombre = $1,
         edad = $2,
         profesion = $3,
         avatar = $4,
         avatar_url = $5,
         tema_ui = $6,
         actualizado_en = NOW()
     WHERE id = $7
     RETURNING *`,
    [nextNombre, nextEdad, nextProfesion, nextAvatar, nextAvatarUrl, nextTema, userId]
  );

  return sanitizeUser(rows[0]);
}

export async function changeMyPassword(db, userId, { currentPassword, newPassword }, clientMeta = {}) {
  const { rows } = await db.query(
    `SELECT * FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const user = rows[0];
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  if (!verifyPassword(currentPassword, user.password_hash)) {
    throw new AppError(401, 'INVALID_CURRENT_PASSWORD', 'La contraseña actual es incorrecta');
  }

  const minLen = user.rol === 'ADMIN' ? 10 : 8;
  if (!newPassword || String(newPassword).length < minLen) {
    throw new AppError(400, 'WEAK_PASSWORD', `La nueva contraseña debe tener al menos ${minLen} caracteres`);
  }

  const nextHash = hashPassword(newPassword);
  const updRes = await db.query(
    `UPDATE usuarios
     SET password_hash = $1,
         token_version = token_version + 1,
         actualizado_en = NOW()
     WHERE id = $2
     RETURNING *`,
    [nextHash, userId]
  );
  const updatedUser = updRes.rows[0];

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'PASSWORD_CHANGED',
    metodo: 'PATCH',
    ruta: '/api/auth/me/password',
    statusHttp: 200,
    usuarioId: userId,
    rolActor: updatedUser.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: 'Cambio de contraseña y rotacion de token_version'
  });

  const token = signToken(updatedUser);
  return { ok: true, token, user: sanitizeUser(updatedUser) };
}

export async function logoutAllSessions(db, userId, { keepCurrent = false } = {}, clientMeta = {}) {
  const updRes = await db.query(
    `UPDATE usuarios
     SET token_version = token_version + 1,
         actualizado_en = NOW()
     WHERE id = $1 AND activo = TRUE
     RETURNING *`,
    [userId]
  );
  const updatedUser = updRes.rows[0];
  if (!updatedUser) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'SESSIONS_REVOKED',
    metodo: 'POST',
    ruta: '/api/auth/me/logout-all',
    statusHttp: 200,
    usuarioId: userId,
    rolActor: updatedUser.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: keepCurrent
      ? 'Cierre remoto de otras sesiones conservando sesion actual'
      : 'Cierre global de todas las sesiones del usuario'
  });

  if (keepCurrent) {
    return {
      ok: true,
      revokedAll: true,
      keepCurrent: true,
      token: signToken(updatedUser),
      user: sanitizeUser(updatedUser)
    };
  }
  return { ok: true, revokedAll: true, keepCurrent: false };
}

export async function requestPasswordReset(db, { email }, clientMeta = {}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const status = getEmailTransportStatus();
  const { rows } = await db.query(
    `SELECT id, nombre, email FROM usuarios WHERE LOWER(email) = $1 AND activo = TRUE LIMIT 1`,
    [normalizedEmail]
  );
  const user = rows[0];

  if (user) {
    const { rawToken } = await issueAuthTokenRecord(db, user.id, 'RESET_PASSWORD', 30);
    const config = getConfig();
    const resetLink = `${config.publicAppUrl.replace(/\/+$/, '')}/?reset_token=${rawToken}`;
    await sendTransactionalEmail({
      to: user.email,
      subject: 'Restablecé tu clave de Entrenhábitos',
      text: `Hola ${user.nombre}, usá este enlace para crear una nueva clave (expira en 30 min): ${resetLink}`,
      html: `<p>Hola <strong>${user.nombre}</strong>,</p><p>Usá este enlace para crear una nueva clave (expira en 30 minutos):</p><p><a href="${resetLink}">Restablecer contraseña</a></p>`
    });

    await recordSecurityEvent(db, {
      nivel: 'INFO',
      codigoEvento: 'PASSWORD_RESET_REQUESTED',
      metodo: 'POST',
      ruta: '/api/auth/forgot-password',
      statusHttp: 200,
      usuarioId: user.id,
      rolActor: 'ANON',
      ipOrigen: clientMeta.ipOrigen || null,
      userAgent: clientMeta.userAgent || null,
      detalle: `Solicitud de recupero procesada (entrega correo: ${status.enabled ? 'activa' : 'en espera de proveedor'})`
    });
  }

  return {
    ok: true,
    emailDeliveryActive: status.enabled,
    message: 'Si el correo existe en Entrenhábitos, enviaremos instrucciones para restablecer tu clave.'
  };
}

export async function resetPasswordWithToken(db, { token, newPassword }, clientMeta = {}) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken || cleanToken.length < 20) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'El enlace de recuperacion es invalido o ya vencio');
  }
  const tokenHash = sha256Hex(cleanToken);

  const updated = await db.transaction(async (tx) => {
    const res = await tx.query(
      `SELECT t.id AS token_id, u.id AS user_id, u.rol, u.email
       FROM tokens_autenticacion t
       JOIN usuarios u ON u.id = t.usuario_id
       WHERE t.token_hash = $1
         AND t.tipo = 'RESET_PASSWORD'
         AND t.usado_en IS NULL
         AND t.expira_en > NOW()
         AND u.activo = TRUE
       LIMIT 1`,
      [tokenHash]
    );
    const match = res.rows[0];
    if (!match) {
      throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'El enlace de recuperacion es invalido o ya vencio');
    }

    const minLen = match.rol === 'ADMIN' ? 10 : 8;
    if (!newPassword || String(newPassword).length < minLen) {
      throw new AppError(400, 'WEAK_PASSWORD', `La nueva contraseña debe tener al menos ${minLen} caracteres`);
    }

    await tx.query(`UPDATE tokens_autenticacion SET usado_en = NOW() WHERE id = $1`, [match.token_id]);
    const nextHash = hashPassword(newPassword);
    await tx.query(
      `UPDATE usuarios
       SET password_hash = $1,
           token_version = token_version + 1,
           actualizado_en = NOW()
       WHERE id = $2`,
      [nextHash, match.user_id]
    );

    return match;
  });

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'PASSWORD_RESET',
    metodo: 'POST',
    ruta: '/api/auth/reset-password',
    statusHttp: 200,
    usuarioId: updated.user_id,
    rolActor: updated.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: 'Contrasena restablecida mediante token temporal y sesiones previas revocadas'
  });

  return {
    ok: true,
    message: 'Clave actualizada correctamente. Ya podés ingresar con tu nueva contraseña.'
  };
}

export async function verifyEmailWithToken(db, { token }) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken || cleanToken.length < 20) {
    throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'El enlace de verificacion es invalido o expiro');
  }
  const tokenHash = sha256Hex(cleanToken);

  const verified = await db.transaction(async (tx) => {
    const res = await tx.query(
      `SELECT t.id AS token_id, u.id AS user_id
       FROM tokens_autenticacion t
       JOIN usuarios u ON u.id = t.usuario_id
       WHERE t.token_hash = $1
         AND t.tipo = 'VERIFY_EMAIL'
         AND t.usado_en IS NULL
         AND t.expira_en > NOW()
         AND u.activo = TRUE
       LIMIT 1`,
      [tokenHash]
    );
    const match = res.rows[0];
    if (!match) {
      throw new AppError(400, 'INVALID_OR_EXPIRED_TOKEN', 'El enlace de verificacion es invalido o expiro');
    }

    await tx.query(`UPDATE tokens_autenticacion SET usado_en = NOW() WHERE id = $1`, [match.token_id]);
    const userRes = await tx.query(
      `UPDATE usuarios
       SET email_verificado = TRUE,
           email_verificado_en = COALESCE(email_verificado_en, NOW()),
           actualizado_en = NOW()
       WHERE id = $1
       RETURNING *`,
      [match.user_id]
    );
    return userRes.rows[0];
  });

  return {
    ok: true,
    user: sanitizeUser(verified),
    message: 'Correo confirmado correctamente.'
  };
}

export async function resendVerificationEmail(db, userId) {
  const { rows } = await db.query(
    `SELECT id, nombre, email, email_verificado FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const user = rows[0];
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  if (user.email_verificado) {
    return { ok: true, alreadyVerified: true, message: 'Tu correo ya se encuentra verificado.' };
  }

  const { rawToken } = await issueAuthTokenRecord(db, user.id, 'VERIFY_EMAIL', 24 * 60);
  const config = getConfig();
  const verifyLink = `${config.publicAppUrl.replace(/\/+$/, '')}/?verify_token=${rawToken}`;
  const delivery = await sendTransactionalEmail({
    to: user.email,
    subject: 'Confirmá tu correo en Entrenhábitos',
    text: `Hola ${user.nombre}, confirmá tu correo aquí (válido 24 h): ${verifyLink}`,
    html: `<p>Hola <strong>${user.nombre}</strong>,</p><p><a href="${verifyLink}">Confirmar correo</a></p>`
  });

  return {
    ok: true,
    alreadyVerified: false,
    emailDeliveryActive: delivery.delivered || getEmailTransportStatus().enabled,
    message: getEmailTransportStatus().enabled
      ? 'Te enviamos un nuevo correo de confirmación.'
      : 'Enlace generado; el envío automático por correo se activará al configurar el proveedor.'
  };
}

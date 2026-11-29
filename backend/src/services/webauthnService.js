import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse
} from '@simplewebauthn/server';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { signToken } from '../middleware/auth.js';
import { recordSecurityEvent } from './auditService.js';
import { sanitizeUser } from './authService.js';

const RP_NAME = 'Entrenhabitos';

/**
 * Resuelve RP ID y Origin esperados validando de forma Fail-Closed contra origenes permitidos.
 */
export function resolveWebAuthnContext(req) {
  const config = getConfig();
  const originHeader = String(req.headers?.origin || '').trim();
  const hostHeader = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').trim();
  const protoHeader = String(req.headers?.['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();

  let candidateOrigin = originHeader;
  if (!candidateOrigin && hostHeader) {
    candidateOrigin = `${protoHeader || 'https'}://${hostHeader}`;
  }
  if (!candidateOrigin) {
    candidateOrigin = config.publicAppUrl;
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(candidateOrigin);
  } catch {
    throw new AppError(400, 'INVALID_WEBAUTHN_ORIGIN', 'Origen WebAuthn invalido');
  }

  const allowedSet = new Set(
    [config.publicAppUrl, config.netlifySiteUrl, config.netlifyDeployPrimeUrl]
      .concat(String(config.corsOrigin || '').split(',').map((s) => s.trim()))
      .filter(Boolean)
      .map((u) => {
        try {
          return new URL(u).origin;
        } catch {
          return '';
        }
      })
      .filter(Boolean)
  );

  const isLocalHost =
    parsedOrigin.hostname === 'localhost' ||
    parsedOrigin.hostname === '127.0.0.1' ||
    /^192\.168\.\d+\.\d+$/.test(parsedOrigin.hostname);

  const isProduction = config.nodeEnv === 'production';
  if (isProduction && !allowedSet.has(parsedOrigin.origin)) {
    throw new AppError(403, 'WEBAUTHN_ORIGIN_FORBIDDEN', 'Origen no autorizado para Passkeys');
  }
  if (!isProduction && !allowedSet.has(parsedOrigin.origin) && !isLocalHost && config.corsOrigin !== '*') {
    throw new AppError(403, 'WEBAUTHN_ORIGIN_FORBIDDEN', 'Origen no autorizado para Passkeys');
  }

  return {
    origin: parsedOrigin.origin,
    rpID: parsedOrigin.hostname,
    rpName: RP_NAME
  };
}

export async function listUserCredentials(db, userId) {
  const { rows } = await db.query(
    `SELECT id, credential_id, transports_json, nombre_dispositivo, creado_en, ultimo_uso_en
     FROM webauthn_credenciales
     WHERE usuario_id = $1
     ORDER BY creado_en DESC`,
    [userId]
  );
  return rows.map((r) => ({
    id: r.id,
    credentialId: r.credential_id,
    transports: r.transports_json || [],
    nombreDispositivo: r.nombre_dispositivo || 'Dispositivo biometrico',
    creadoEn: r.creado_en,
    ultimoUsoEn: r.ultimo_uso_en
  }));
}

export async function createRegistrationOptionsForUser(db, req, userId) {
  const ctx = resolveWebAuthnContext(req);
  const { rows } = await db.query(
    `SELECT id, codigo_externo, nombre, email FROM usuarios WHERE id = $1 AND activo = TRUE`,
    [userId]
  );
  const user = rows[0];
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  const existingCreds = await db.query(
    `SELECT credential_id, transports_json FROM webauthn_credenciales WHERE usuario_id = $1`,
    [user.id]
  );

  const options = await generateRegistrationOptions({
    rpName: ctx.rpName,
    rpID: ctx.rpID,
    userName: user.email,
    userID: new Uint8Array(Buffer.from(`eh_user_${user.id}`, 'utf8')),
    userDisplayName: user.nombre,
    attestationType: 'none',
    excludeCredentials: existingCreds.rows.map((c) => ({
      id: c.credential_id,
      transports: Array.isArray(c.transports_json) ? c.transports_json : undefined
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred'
    }
  });

  await db.query(
    `INSERT INTO webauthn_desafios (usuario_id, email_hint, tipo, challenge, expira_en)
     VALUES ($1, $2, 'REGISTER', $3, NOW() + INTERVAL '5 minutes')`,
    [user.id, user.email, options.challenge]
  );

  return options;
}

export async function verifyAndSaveRegistration(db, req, userId, { response, nombreDispositivo = '' }, clientMeta = {}) {
  const ctx = resolveWebAuthnContext(req);
  const challengeRes = await db.query(
    `SELECT * FROM webauthn_desafios
     WHERE usuario_id = $1 AND tipo = 'REGISTER' AND usado_en IS NULL AND expira_en > NOW()
     ORDER BY id DESC LIMIT 1`,
    [userId]
  );
  const challengeRow = challengeRes.rows[0];
  if (!challengeRow) {
    throw new AppError(400, 'WEBAUTHN_CHALLENGE_EXPIRED', 'El desafio biometrico expiro. Intenta nuevamente.');
  }

  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challengeRow.challenge,
      expectedOrigin: ctx.origin,
      expectedRPID: ctx.rpID,
      requireUserVerification: false
    });
  } catch {
    throw new AppError(400, 'WEBAUTHN_VERIFICATION_FAILED', 'No se pudo validar la credencial biometrica');
  }

  if (!verification?.verified || !verification.registrationInfo) {
    throw new AppError(400, 'WEBAUTHN_VERIFICATION_FAILED', 'Registro biometrico no verificado');
  }

  const { credential } = verification.registrationInfo;
  const publicKeyB64 = Buffer.from(credential.publicKey).toString('base64');
  const transports = Array.isArray(credential.transports)
    ? credential.transports
    : Array.isArray(response?.response?.transports)
      ? response.response.transports
      : [];
  const deviceLabel = String(nombreDispositivo || '').trim().slice(0, 100) || 'Passkey del dispositivo';

  const saved = await db.transaction(async (tx) => {
    await tx.query(`UPDATE webauthn_desafios SET usado_en = NOW() WHERE id = $1`, [challengeRow.id]);
    const ins = await tx.query(
      `INSERT INTO webauthn_credenciales (
         usuario_id, credential_id, public_key_b64, counter, transports_json, nombre_dispositivo
       ) VALUES ($1, $2, $3, $4, $5::jsonb, $6)
       ON CONFLICT (credential_id) DO UPDATE SET
         public_key_b64 = EXCLUDED.public_key_b64,
         counter = EXCLUDED.counter,
         transports_json = EXCLUDED.transports_json,
         nombre_dispositivo = EXCLUDED.nombre_dispositivo
       RETURNING id, credential_id, transports_json, nombre_dispositivo, creado_en, ultimo_uso_en`,
      [userId, credential.id, publicKeyB64, Number(credential.counter || 0), JSON.stringify(transports), deviceLabel]
    );
    return ins.rows[0];
  });

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'WEBAUTHN_REGISTERED',
    metodo: 'POST',
    ruta: '/api/auth/webauthn/register/verify',
    statusHttp: 201,
    usuarioId: userId,
    rolActor: req.user?.rol || null,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: `Passkey registrada (${deviceLabel})`
  });

  return {
    id: saved.id,
    credentialId: saved.credential_id,
    transports: saved.transports_json || [],
    nombreDispositivo: saved.nombre_dispositivo,
    creadoEn: saved.creado_en
  };
}

export async function deleteUserCredential(db, userId, credentialRowId) {
  const id = Number(credentialRowId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_CREDENTIAL_ID', 'Identificador de credencial invalido');
  }
  const { rows } = await db.query(
    `DELETE FROM webauthn_credenciales WHERE id = $1 AND usuario_id = $2 RETURNING id`,
    [id, userId]
  );
  if (!rows[0]) {
    throw new AppError(404, 'CREDENTIAL_NOT_FOUND', 'Credencial biometrica no encontrada');
  }
  return { deleted: true, id };
}

export async function createAuthenticationOptions(db, req, { email = '' } = {}) {
  const ctx = resolveWebAuthnContext(req);
  const cleanEmail = String(email || '').trim().toLowerCase();
  let allowCredentials;
  let userId = null;

  if (cleanEmail) {
    const userRes = await db.query(
      `SELECT id FROM usuarios WHERE LOWER(email) = $1 AND activo = TRUE LIMIT 1`,
      [cleanEmail]
    );
    if (userRes.rows[0]) {
      userId = userRes.rows[0].id;
      const credsRes = await db.query(
        `SELECT credential_id, transports_json FROM webauthn_credenciales WHERE usuario_id = $1`,
        [userId]
      );
      if (credsRes.rows.length > 0) {
        allowCredentials = credsRes.rows.map((c) => ({
          id: c.credential_id,
          transports: Array.isArray(c.transports_json) ? c.transports_json : undefined
        }));
      }
    }
  }

  const options = await generateAuthenticationOptions({
    rpID: ctx.rpID,
    allowCredentials,
    userVerification: 'preferred'
  });

  await db.query(
    `INSERT INTO webauthn_desafios (usuario_id, email_hint, tipo, challenge, expira_en)
     VALUES ($1, $2, 'LOGIN', $3, NOW() + INTERVAL '5 minutes')`,
    [userId, cleanEmail || null, options.challenge]
  );

  return options;
}

export async function verifyAuthenticationAndLogin(db, req, { response, challenge }, clientMeta = {}) {
  const ctx = resolveWebAuthnContext(req);
  const credentialId = String(response?.id || '').trim();
  const cleanChallenge = String(challenge || '').trim();
  if (!credentialId || !cleanChallenge) {
    throw new AppError(400, 'INVALID_WEBAUTHN_PAYLOAD', 'Respuesta biometrica incompleta');
  }

  const challengeRes = await db.query(
    `SELECT * FROM webauthn_desafios
     WHERE challenge = $1 AND tipo = 'LOGIN' AND usado_en IS NULL AND expira_en > NOW()
     LIMIT 1`,
    [cleanChallenge]
  );
  const challengeRow = challengeRes.rows[0];
  if (!challengeRow) {
    throw new AppError(401, 'WEBAUTHN_CHALLENGE_EXPIRED', 'El desafio biometrico expiro');
  }

  const credRes = await db.query(
    `SELECT wc.*, u.id AS u_id, u.codigo_externo, u.nombre, u.email, u.rol, u.edad, u.profesion,
            u.avatar, u.avatar_url, u.tema_ui, u.email_verificado, u.coach_asignado_id, u.es_demo,
            u.activo, u.token_version
     FROM webauthn_credenciales wc
     JOIN usuarios u ON u.id = wc.usuario_id
     WHERE wc.credential_id = $1 AND u.activo = TRUE
     LIMIT 1`,
    [credentialId]
  );
  const cred = credRes.rows[0];
  if (!cred) {
    throw new AppError(401, 'WEBAUTHN_UNKNOWN_CREDENTIAL', 'Huella o Face ID no reconocido en esta cuenta');
  }

  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challengeRow.challenge,
      expectedOrigin: ctx.origin,
      expectedRPID: ctx.rpID,
      credential: {
        id: cred.credential_id,
        publicKey: new Uint8Array(Buffer.from(cred.public_key_b64, 'base64')),
        counter: Number(cred.counter || 0),
        transports: Array.isArray(cred.transports_json) ? cred.transports_json : undefined
      },
      requireUserVerification: false
    });
  } catch {
    throw new AppError(401, 'WEBAUTHN_AUTH_FAILED', 'No se pudo validar tu biometria');
  }

  if (!verification?.verified) {
    throw new AppError(401, 'WEBAUTHN_AUTH_FAILED', 'Firma biometrica rechazada');
  }

  const nextCounter = Number(verification.authenticationInfo?.newCounter ?? cred.counter ?? 0);
  await db.transaction(async (tx) => {
    await tx.query(`UPDATE webauthn_desafios SET usado_en = NOW() WHERE id = $1`, [challengeRow.id]);
    await tx.query(
      `UPDATE webauthn_credenciales
       SET counter = $1, ultimo_uso_en = NOW()
       WHERE id = $2`,
      [nextCounter, cred.id]
    );
  });

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'WEBAUTHN_LOGIN',
    metodo: 'POST',
    ruta: '/api/auth/webauthn/login/verify',
    statusHttp: 200,
    usuarioId: cred.usuario_id,
    rolActor: cred.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: 'Inicio de sesion biometrico WebAuthn exitoso'
  });

  const userPayload = {
    id: cred.u_id,
    codigo_externo: cred.codigo_externo,
    nombre: cred.nombre,
    email: cred.email,
    rol: cred.rol,
    edad: cred.edad,
    profesion: cred.profesion,
    avatar: cred.avatar,
    avatar_url: cred.avatar_url,
    tema_ui: cred.tema_ui,
    email_verificado: cred.email_verificado,
    coach_asignado_id: cred.coach_asignado_id,
    es_demo: cred.es_demo,
    token_version: cred.token_version
  };

  return {
    token: signToken(userPayload),
    user: sanitizeUser(userPayload)
  };
}

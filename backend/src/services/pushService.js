import { setVapidDetails, sendNotification } from 'web-push';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function getVapidStatus() {
  const config = getConfig();
  const enabled = Boolean(config.vapidPublicKey && config.vapidPrivateKey);
  return {
    enabled,
    publicKey: config.vapidPublicKey || null
  };
}

function configureVapidOrThrow() {
  const config = getConfig();
  if (!config.vapidPublicKey || !config.vapidPrivateKey) {
    return false;
  }
  setVapidDetails(
    config.vapidSubject || 'mailto:soporte@entrenhabitos.app',
    config.vapidPublicKey,
    config.vapidPrivateKey
  );
  return true;
}

export async function getUserPushStatus(db, userId) {
  const vapid = getVapidStatus();
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS active_count
     FROM push_suscripciones
     WHERE usuario_id = $1 AND activo = TRUE`,
    [userId]
  );
  return {
    enabled: vapid.enabled,
    publicKey: vapid.publicKey,
    subscribedCount: Number(rows[0]?.active_count || 0)
  };
}

export async function subscribeUserPush(db, userId, { endpoint, keys, userAgent = '' }) {
  const cleanEndpoint = String(endpoint || '').trim();
  if (!cleanEndpoint.startsWith('https://') && !cleanEndpoint.startsWith('http://localhost')) {
    throw new AppError(400, 'INVALID_PUSH_ENDPOINT', 'Endpoint Web Push invalido');
  }
  const p256dh = String(keys?.p256dh || '').trim();
  const auth = String(keys?.auth || '').trim();
  if (!p256dh || !auth) {
    throw new AppError(400, 'INVALID_PUSH_KEYS', 'Claves de suscripcion Push incompletas');
  }

  const { rows } = await db.query(
    `INSERT INTO push_suscripciones (usuario_id, endpoint, p256dh, auth, user_agent, activo, actualizado_en)
     VALUES ($1, $2, $3, $4, $5, TRUE, NOW())
     ON CONFLICT (endpoint) DO UPDATE SET
       usuario_id = EXCLUDED.usuario_id,
       p256dh = EXCLUDED.p256dh,
       auth = EXCLUDED.auth,
       user_agent = EXCLUDED.user_agent,
       activo = TRUE,
       actualizado_en = NOW()
     RETURNING id, endpoint, activo, actualizado_en`,
    [userId, cleanEndpoint, p256dh, auth, String(userAgent || '').slice(0, 255) || null]
  );

  return rows[0];
}

export async function unsubscribeUserPush(db, userId, { endpoint = '' } = {}) {
  const cleanEndpoint = String(endpoint || '').trim();
  if (cleanEndpoint) {
    const { rows } = await db.query(
      `DELETE FROM push_suscripciones WHERE usuario_id = $1 AND endpoint = $2 RETURNING id`,
      [userId, cleanEndpoint]
    );
    return { unsubscribed: rows.length };
  }
  const { rows } = await db.query(
    `DELETE FROM push_suscripciones WHERE usuario_id = $1 RETURNING id`,
    [userId]
  );
  return { unsubscribed: rows.length };
}

export async function sendPushNotification(db, userId, payload = {}) {
  if (!configureVapidOrThrow()) {
    return { sent: 0, mode: 'vapid_not_configured' };
  }

  const { rows } = await db.query(
    `SELECT id, endpoint, p256dh, auth
     FROM push_suscripciones
     WHERE usuario_id = $1 AND activo = TRUE`,
    [userId]
  );

  let sent = 0;
  for (const sub of rows) {
    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth }
        },
        JSON.stringify(payload)
      );
      sent += 1;
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        await db.query(`DELETE FROM push_suscripciones WHERE id = $1`, [sub.id]);
      }
    }
  }
  return { sent, mode: 'sent' };
}

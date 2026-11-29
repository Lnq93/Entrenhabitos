import { AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../middleware/auth.js';
import { recordSecurityEvent } from './auditService.js';

export async function getAdminTelemetry(db) {
  const startedAt = Date.now();
  await db.query('SELECT 1 AS ok');
  const dbLatencyMs = Date.now() - startedAt;

  const [usersRes, riskRes, activityRes, legalRes, logsRes, rlsRes] = await Promise.all([
    db.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE rol = 'ALUMNO' AND es_demo = FALSE)::int AS alumnos_reales,
         COUNT(*) FILTER (WHERE rol = 'ALUMNO' AND es_demo = TRUE)::int AS alumnos_demo,
         COUNT(*) FILTER (WHERE rol = 'COACH')::int AS coaches,
         COUNT(*) FILTER (WHERE rol = 'ADMIN')::int AS admins
       FROM usuarios
       WHERE activo = TRUE`
    ),
    db.query(
      `SELECT
         COUNT(*) FILTER (WHERE alerta_riesgo = 'verde')::int AS verde,
         COUNT(*) FILTER (WHERE alerta_riesgo = 'amarillo')::int AS amarillo,
         COUNT(*) FILTER (WHERE alerta_riesgo = 'rojo')::int AS rojo
       FROM perfiles_adherencia`
    ),
    db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM checkins_adherencia) AS checkins_total,
         (SELECT COUNT(*)::int FROM entrevistas_1a1) AS entrevistas_total,
         (SELECT COUNT(*)::int FROM prescripciones_coach) AS prescripciones_total`
    ),
    db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM consentimientos_legales) AS consentimientos_total,
         (SELECT COUNT(*)::int FROM solicitudes_arco_arrepentimiento) AS solicitudes_total,
         (SELECT COUNT(*)::int FROM solicitudes_arco_arrepentimiento WHERE estado = 'recibida') AS solicitudes_pendientes`
    ),
    db.query(
      `SELECT
         COUNT(*) FILTER (WHERE creado_en >= NOW() - INTERVAL '24 hours')::int AS total_24h,
         COUNT(*) FILTER (WHERE status_http = 401 AND creado_en >= NOW() - INTERVAL '24 hours')::int AS fallos_auth_401,
         COUNT(*) FILTER (WHERE status_http = 403 AND creado_en >= NOW() - INTERVAL '24 hours')::int AS rechazos_rbac_403,
         COUNT(*) FILTER (WHERE status_http = 429 AND creado_en >= NOW() - INTERVAL '24 hours')::int AS rate_limited_429,
         COUNT(*) FILTER (WHERE status_http >= 500 AND creado_en >= NOW() - INTERVAL '24 hours')::int AS errores_5xx
       FROM logs_seguridad_auditoria`
    ),
    db.query(
      `SELECT
         COUNT(*)::int AS total_tablas,
         COUNT(*) FILTER (WHERE rowsecurity = TRUE)::int AS tablas_con_rls
       FROM pg_tables
       WHERE schemaname = 'public'`
    )
  ]);

  const u = usersRes.rows[0] || {};
  const r = riskRes.rows[0] || {};
  const a = activityRes.rows[0] || {};
  const l = legalRes.rows[0] || {};
  const s = logsRes.rows[0] || {};
  const rls = rlsRes.rows[0] || { total_tablas: 0, tablas_con_rls: 0 };

  const totalTablas = Number(rls.total_tablas || 0);
  const tablasConRls = Number(rls.tablas_con_rls || 0);

  return {
    timestampUtc: new Date().toISOString(),
    dbEngine: db.engine || 'postgres',
    dbLatencyMs,
    rlsStatus: {
      totalTablas,
      tablasConRls,
      todasProtegidas: totalTablas > 0 && totalTablas === tablasConRls
    },
    usuarios: {
      total: Number(u.total || 0),
      alumnosReales: Number(u.alumnos_reales || 0),
      alumnosDemo: Number(u.alumnos_demo || 0),
      coaches: Number(u.coaches || 0),
      admins: Number(u.admins || 0)
    },
    riesgoCohorte: {
      verde: Number(r.verde || 0),
      amarillo: Number(r.amarillo || 0),
      rojo: Number(r.rojo || 0)
    },
    actividad: {
      checkinsTotal: Number(a.checkins_total || 0),
      entrevistasTotal: Number(a.entrevistas_total || 0),
      prescripcionesTotal: Number(a.prescripciones_total || 0)
    },
    legal: {
      consentimientosTotal: Number(l.consentimientos_total || 0),
      solicitudesTotal: Number(l.solicitudes_total || 0),
      solicitudesPendientes: Number(l.solicitudes_pendientes || 0)
    },
    seguridad24h: {
      total24h: Number(s.total_24h || 0),
      fallosAuth401: Number(s.fallos_auth_401 || 0),
      rechazosRbac403: Number(s.rechazos_rbac_403 || 0),
      rateLimited429: Number(s.rate_limited_429 || 0),
      errores5xx: Number(s.errores_5xx || 0)
    }
  };
}

export async function listSecurityLogs(db, { statusMin = null, codigoEvento = '', nivel = '', limit = 50 } = {}) {
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  const clauses = [];
  const params = [];

  if (statusMin !== null && statusMin !== undefined && String(statusMin).trim() !== '') {
    const parsedStatus = Number(statusMin);
    if (!Number.isInteger(parsedStatus) || parsedStatus < 100 || parsedStatus > 599) {
      return [];
    }
    params.push(parsedStatus);
    clauses.push(`l.status_http >= $${params.length}`);
  }
  if (codigoEvento && String(codigoEvento).trim() !== '') {
    params.push(String(codigoEvento).trim().toUpperCase());
    clauses.push(`l.codigo_evento = $${params.length}`);
  }
  if (nivel && String(nivel).trim() !== '') {
    params.push(String(nivel).trim().toUpperCase());
    clauses.push(`l.nivel = $${params.length}`);
  }

  params.push(safeLimit);
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT l.id, l.nivel, l.codigo_evento, l.metodo, l.ruta, l.status_http,
            l.usuario_id, u.email AS usuario_email, l.rol_actor, l.ip_origen,
            l.user_agent, l.detalle_sanitizado, l.creado_en
     FROM logs_seguridad_auditoria l
     LEFT JOIN usuarios u ON u.id = l.usuario_id
     ${whereSql}
     ORDER BY l.creado_en DESC, l.id DESC
     LIMIT $${params.length}`,
    params
  );

  return rows;
}

export async function getLegalAuditOverview(db, { limit = 50 } = {}) {
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  const [consentsRes, requestsRes, statsRes] = await Promise.all([
    db.query(
      `SELECT c.id, c.usuario_id, u.nombre AS usuario_nombre, u.email AS usuario_email, u.rol AS usuario_rol,
              c.version_terminos, c.version_privacidad, c.acepto_terminos_apto_fisico,
              c.acepto_datos_sensibles, c.acepto_transferencia_intl, c.acepto_comunicaciones,
              c.ip_origen, c.aceptado_en
       FROM consentimientos_legales c
       LEFT JOIN usuarios u ON u.id = c.usuario_id
       ORDER BY c.aceptado_en DESC, c.id DESC
       LIMIT $1`,
      [safeLimit]
    ),
    db.query(
      `SELECT s.id, s.codigo_tramite, s.usuario_id, s.tipo, s.email_contacto, s.nombre_solicitante,
              s.detalle, s.estado, s.creado_en, s.resuelto_en
       FROM solicitudes_arco_arrepentimiento s
       ORDER BY s.creado_en DESC, s.id DESC
       LIMIT $1`,
      [safeLimit]
    ),
    db.query(
      `SELECT tipo, estado, COUNT(*)::int AS cantidad
       FROM solicitudes_arco_arrepentimiento
       GROUP BY tipo, estado
       ORDER BY tipo, estado`
    )
  ]);

  return {
    consentimientos: consentsRes.rows,
    solicitudes: requestsRes.rows,
    resumenSolicitudes: statsRes.rows
  };
}

export async function updateLegalRequestStatus(db, adminUser, requestId, { estado, notaAdmin = '' }, clientMeta = {}) {
  const id = Number(requestId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_REQUEST_ID', 'Identificador de solicitud invalido');
  }

  const existing = await db.query(`SELECT * FROM solicitudes_arco_arrepentimiento WHERE id = $1`, [id]);
  if (!existing.rows[0]) {
    throw new AppError(404, 'LEGAL_REQUEST_NOT_FOUND', 'Solicitud legal no encontrada');
  }

  const cleanNota = String(notaAdmin || '').trim().slice(0, 400);
  const currentDetail = existing.rows[0].detalle || '';
  const nextDetail = cleanNota
    ? `${currentDetail}\n[ADMIN ${new Date().toISOString()}]: ${cleanNota}`.slice(0, 1500)
    : currentDetail;

  // Invariante anti-errores: al pasar a 'completada' fijar NOW(); al reabrir limpiar resuelto_en = NULL
  const { rows } = await db.query(
    `UPDATE solicitudes_arco_arrepentimiento
     SET estado = $1::varchar,
         detalle = $2,
         resuelto_en = CASE WHEN $1::varchar = 'completada' THEN NOW() ELSE NULL END
     WHERE id = $3
     RETURNING id, codigo_tramite, usuario_id, tipo, email_contacto, nombre_solicitante, detalle, estado, creado_en, resuelto_en`,
    [estado, nextDetail, id]
  );

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'ADMIN_ACTION',
    metodo: 'PATCH',
    ruta: `/api/admin/legal-requests/${id}`,
    statusHttp: 200,
    usuarioId: adminUser.id,
    rolActor: adminUser.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: `Tramite ${rows[0].codigo_tramite} actualizado a estado ${estado}`
  });

  return rows[0];
}

export async function changeAdminPassword(db, adminUserId, { currentPassword, newPassword }, clientMeta = {}) {
  const { rows } = await db.query(
    `SELECT id, email, rol, password_hash FROM usuarios WHERE id = $1 AND rol = 'ADMIN' AND activo = TRUE`,
    [adminUserId]
  );
  const admin = rows[0];
  if (!admin) {
    throw new AppError(404, 'ADMIN_NOT_FOUND', 'Administrador no encontrado');
  }

  if (!verifyPassword(currentPassword, admin.password_hash)) {
    throw new AppError(401, 'INVALID_CURRENT_PASSWORD', 'La contrasena actual es incorrecta');
  }

  if (!newPassword || String(newPassword).length < 10) {
    throw new AppError(400, 'WEAK_ADMIN_PASSWORD', 'La nueva contrasena de administrador debe tener al menos 10 caracteres');
  }

  const nextHash = hashPassword(newPassword);
  const updRes = await db.query(
    `UPDATE usuarios
     SET password_hash = $1,
         token_version = token_version + 1,
         actualizado_en = NOW()
     WHERE id = $2
     RETURNING id, codigo_externo, nombre, email, rol, token_version`,
    [nextHash, admin.id]
  );
  const updatedAdmin = updRes.rows[0] || { ...admin, token_version: 2 };

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'ADMIN_PASSWORD_CHANGED',
    metodo: 'PATCH',
    ruta: '/api/admin/me/password',
    statusHttp: 200,
    usuarioId: admin.id,
    rolActor: 'ADMIN',
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: 'Contrasena del administrador rotada y sesiones previas revocadas desde Torre de Control'
  });

  return {
    updated: true,
    updatedAtUtc: new Date().toISOString(),
    token: signToken(updatedAdmin)
  };
}

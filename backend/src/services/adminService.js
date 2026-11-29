import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../middleware/auth.js';
import { recordSecurityEvent } from './auditService.js';
import { getEmailTransportStatus } from './emailService.js';
import { getVapidStatus } from './pushService.js';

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

export async function getExecutiveReport(db) {
  const [telemetry, metricsRes, checkinsWindowRes, barriersRes, pendingLegalRes, coachesRes] =
    await Promise.all([
      getAdminTelemetry(db),
      db.query(
        `SELECT
           ROUND(AVG(score_adherencia)::numeric, 1) AS adherencia_media,
           ROUND(AVG(tasa_salvataje_minima)::numeric, 1) AS tsvm_medio,
           ROUND(AVG(mttr_dias)::numeric, 2) AS mttr_medio
         FROM perfiles_adherencia
         WHERE onboarding_completado = TRUE`
      ),
      db.query(
        `SELECT
           COUNT(*) FILTER (WHERE creado_en >= NOW() - INTERVAL '7 days')::int AS checkins_7d,
           COUNT(*) FILTER (WHERE creado_en >= NOW() - INTERVAL '30 days')::int AS checkins_30d,
           COUNT(*) FILTER (WHERE estado = 'ideal' AND creado_en >= NOW() - INTERVAL '30 days')::int AS ideales_30d,
           COUNT(*) FILTER (WHERE estado = 'minima' AND creado_en >= NOW() - INTERVAL '30 days')::int AS minimas_30d,
           COUNT(*) FILTER (WHERE estado = 'missed' AND creado_en >= NOW() - INTERVAL '30 days')::int AS missed_30d,
           COUNT(*) FILTER (WHERE estado = 'descanso_protegido' AND creado_en >= NOW() - INTERVAL '30 days')::int AS descansos_30d
         FROM checkins_adherencia`
      ),
      db.query(
        `SELECT c.barrera_id, COALESCE(b.nombre, c.barrera_id) AS nombre, COALESCE(b.icono, '•') AS icono,
                COUNT(*)::int AS cantidad
         FROM checkins_adherencia c
         LEFT JOIN catalogo_barreras b ON b.id = c.barrera_id
         WHERE c.barrera_id IS NOT NULL
         GROUP BY c.barrera_id, b.nombre, b.icono
         ORDER BY cantidad DESC`
      ),
      db.query(
        `SELECT id, codigo_tramite, tipo, estado, creado_en
         FROM solicitudes_arco_arrepentimiento
         WHERE estado != 'completada'
         ORDER BY creado_en ASC`
      ),
      db.query(
        `SELECT c.id, c.nombre, c.email, c.activo,
                COUNT(a.id) FILTER (WHERE a.rol = 'ALUMNO' AND a.activo = TRUE)::int AS alumnos_asignados
         FROM usuarios c
         LEFT JOIN usuarios a ON a.coach_asignado_id = c.id
         WHERE c.rol = 'COACH'
         GROUP BY c.id
         ORDER BY c.id ASC`
      )
    ]);

  const m = metricsRes.rows[0] || {};
  const cw = checkinsWindowRes.rows[0] || {};
  const totalBarriers = barriersRes.rows.reduce((acc, r) => acc + Number(r.cantidad || 0), 0);
  const barreras = barriersRes.rows.map((r) => {
    const count = Number(r.cantidad || 0);
    return {
      id: r.barrera_id,
      nombre: r.nombre,
      icono: r.icono,
      cantidad: count,
      porcentaje: totalBarriers > 0 ? Math.round((count / totalBarriers) * 100) : 0
    };
  });

  const nowMs = Date.now();
  const plazosLegales = pendingLegalRes.rows.map((req) => {
    const slaHoras = req.tipo === 'ARREPENTIMIENTO' ? 24 : 240;
    const elapsedHoras = Math.max(0, (nowMs - new Date(req.creado_en).getTime()) / 3_600_000);
    const horasRestantes = Number((slaHoras - elapsedHoras).toFixed(1));
    let semaforo = 'verde';
    if (horasRestantes <= Math.max(4, slaHoras * 0.15)) {
      semaforo = 'rojo';
    } else if (horasRestantes <= slaHoras * 0.4) {
      semaforo = 'amarillo';
    }
    return {
      id: req.id,
      codigoTramite: req.codigo_tramite,
      tipo: req.tipo,
      estado: req.estado,
      creadoEn: req.creado_en,
      slaHoras,
      horasRestantes,
      semaforo
    };
  });

  const anomalias = [];
  if (!telemetry.rlsStatus.todasProtegidas) {
    anomalias.push({
      codigo: 'RLS_DESACTIVADO',
      nivel: 'critical',
      mensaje: `Falta RLS en ${telemetry.rlsStatus.totalTablas - telemetry.rlsStatus.tablasConRls} tabla(s).`
    });
  }
  if (telemetry.seguridad24h.errores5xx >= 1) {
    anomalias.push({
      codigo: 'HTTP_5XX_DETECTADO',
      nivel: 'critical',
      mensaje: `${telemetry.seguridad24h.errores5xx} error(es) 5xx en las ultimas 24 h.`
    });
  }
  if (telemetry.seguridad24h.fallosAuth401 >= 10) {
    anomalias.push({
      codigo: 'RAFAGA_401',
      nivel: 'warn',
      mensaje: `${telemetry.seguridad24h.fallosAuth401} intentos no autorizados (401) en 24 h.`
    });
  }
  if (telemetry.seguridad24h.rechazosRbac403 >= 5) {
    anomalias.push({
      codigo: 'RAFAGA_403',
      nivel: 'warn',
      mensaje: `${telemetry.seguridad24h.rechazosRbac403} bloqueos RBAC (403) en 24 h.`
    });
  }
  if (telemetry.seguridad24h.rateLimited429 >= 5) {
    anomalias.push({
      codigo: 'RATE_LIMIT_ALTO',
      nivel: 'warn',
      mensaje: `${telemetry.seguridad24h.rateLimited429} bloqueos por rate limit (429) en 24 h.`
    });
  }
  const vencidosCriticos = plazosLegales.filter((p) => p.semaforo === 'rojo').length;
  if (vencidosCriticos > 0) {
    anomalias.push({
      codigo: 'SLA_LEGAL_PROXIMO',
      nivel: 'warn',
      mensaje: `${vencidosCriticos} tramite(s) legal(es) cerca del vencimiento.`
    });
  }
  if (anomalias.length === 0) {
    anomalias.push({
      codigo: 'SISTEMA_ESTABLE',
      nivel: 'ok',
      mensaje: 'Sin anomalias de seguridad ni vencimientos criticos en las ultimas 24 h.'
    });
  }

  const emailStatus = getEmailTransportStatus();
  const vapidStatus = getVapidStatus();

  return {
    generadoEnUtc: new Date().toISOString(),
    telemetria: telemetry,
    adherenciaGlobal: {
      adherenciaMedia: Number(m.adherencia_media || 0),
      tsvmMedio: Number(m.tsvm_medio || 0),
      mttrMedio: Number(m.mttr_medio || 0),
      checkins7d: Number(cw.checkins_7d || 0),
      checkins30d: Number(cw.checkins_30d || 0),
      ideales30d: Number(cw.ideales_30d || 0),
      minimas30d: Number(cw.minimas_30d || 0),
      missed30d: Number(cw.missed_30d || 0),
      descansos30d: Number(cw.descansos_30d || 0)
    },
    barreras,
    anomalias,
    plazosLegales,
    coaches: coachesRes.rows.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      email: c.email,
      activo: Boolean(c.activo),
      alumnosAsignados: Number(c.alumnos_asignados || 0)
    })),
    serviciosExternos: {
      email: emailStatus,
      vapid: { enabled: vapidStatus.enabled },
      demoModeEnabled: getConfig().enableDemoMode
    }
  };
}

export async function listAdminUsers(db) {
  const { rows } = await db.query(
    `SELECT id, codigo_externo, nombre, email, rol, activo, coach_asignado_id, es_demo,
            token_version, email_verificado, creado_en, actualizado_en
     FROM usuarios
     ORDER BY CASE rol WHEN 'ADMIN' THEN 0 WHEN 'COACH' THEN 1 ELSE 2 END, id ASC`
  );
  return rows.map((r) => ({
    id: r.id,
    codigoExterno: r.codigo_externo,
    nombre: r.nombre,
    email: r.email,
    rol: r.rol,
    activo: Boolean(r.activo),
    coachAsignadoId: r.coach_asignado_id,
    esDemo: Boolean(r.es_demo),
    tokenVersion: Number(r.token_version ?? 1),
    emailVerificado: Boolean(r.email_verificado),
    creadoEn: r.creado_en
  }));
}

export async function revokeUserSessions(db, adminUser, targetUserId, clientMeta = {}) {
  const id = Number(targetUserId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_USER_ID', 'Identificador de usuario invalido');
  }
  const { rows } = await db.query(
    `UPDATE usuarios
     SET token_version = token_version + 1,
         actualizado_en = NOW()
     WHERE id = $1
     RETURNING id, codigo_externo, rol, token_version`,
    [id]
  );
  if (!rows[0]) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'ADMIN_REVOKE_SESSIONS',
    metodo: 'POST',
    ruta: `/api/admin/users/${id}/revoke-sessions`,
    statusHttp: 200,
    usuarioId: adminUser.id,
    rolActor: adminUser.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: `Sesiones revocadas para usuario #${id} (${rows[0].rol})`
  });

  return {
    revoked: true,
    userId: id,
    tokenVersion: Number(rows[0].token_version)
  };
}

export async function assignUserCoach(db, adminUser, targetUserId, { coachId = null }, clientMeta = {}) {
  const id = Number(targetUserId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_USER_ID', 'Identificador de alumno invalido');
  }

  const targetRes = await db.query(`SELECT id, rol FROM usuarios WHERE id = $1`, [id]);
  if (!targetRes.rows[0]) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }
  if (targetRes.rows[0].rol !== 'ALUMNO') {
    throw new AppError(400, 'ONLY_STUDENTS_ASSIGNABLE', 'Solo se puede asignar coach a usuarios con rol ALUMNO');
  }

  let nextCoachId = null;
  if (coachId !== null && coachId !== undefined && coachId !== '') {
    const cid = Number(coachId);
    if (!Number.isInteger(cid) || cid <= 0) {
      throw new AppError(400, 'INVALID_COACH_ID', 'Identificador de coach invalido');
    }
    const coachRes = await db.query(
      `SELECT id FROM usuarios WHERE id = $1 AND rol = 'COACH' AND activo = TRUE`,
      [cid]
    );
    if (!coachRes.rows[0]) {
      throw new AppError(404, 'COACH_NOT_FOUND', 'Coach activo no encontrado');
    }
    nextCoachId = cid;
  }

  await db.query(
    `UPDATE usuarios SET coach_asignado_id = $1, actualizado_en = NOW() WHERE id = $2`,
    [nextCoachId, id]
  );

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'ADMIN_ASSIGN_COACH',
    metodo: 'PATCH',
    ruta: `/api/admin/users/${id}/coach`,
    statusHttp: 200,
    usuarioId: adminUser.id,
    rolActor: adminUser.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: `Alumno #${id} asignado a coach #${nextCoachId ?? 'sin_asignar'}`
  });

  return { updated: true, userId: id, coachAsignadoId: nextCoachId };
}

export async function updateUserStatus(db, adminUser, targetUserId, { activo }, clientMeta = {}) {
  const id = Number(targetUserId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_USER_ID', 'Identificador de usuario invalido');
  }
  if (id === Number(adminUser.id) && activo === false) {
    throw new AppError(400, 'CANNOT_DISABLE_SELF', 'No podes desactivar tu propia cuenta administradora');
  }

  const { rows } = await db.query(
    `UPDATE usuarios
     SET activo = $1,
         token_version = CASE WHEN $1 = FALSE THEN token_version + 1 ELSE token_version END,
         actualizado_en = NOW()
     WHERE id = $2
     RETURNING id, rol, activo, token_version`,
    [Boolean(activo), id]
  );
  if (!rows[0]) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
  }

  await recordSecurityEvent(db, {
    nivel: 'INFO',
    codigoEvento: 'ADMIN_USER_STATUS',
    metodo: 'PATCH',
    ruta: `/api/admin/users/${id}/status`,
    statusHttp: 200,
    usuarioId: adminUser.id,
    rolActor: adminUser.rol,
    ipOrigen: clientMeta.ipOrigen || null,
    userAgent: clientMeta.userAgent || null,
    detalle: `Usuario #${id} actualizado a activo=${Boolean(activo)}`
  });

  return {
    updated: true,
    userId: id,
    activo: Boolean(rows[0].activo),
    tokenVersion: Number(rows[0].token_version)
  };
}

export async function exportExecutiveReport(db, { format = 'json' } = {}) {
  const report = await getExecutiveReport(db);
  const { rows: anonProfiles } = await db.query(
    `SELECT u.id AS alumno_ref, p.arquetipo_key, p.alerta_riesgo,
            p.score_adherencia, p.tasa_salvataje_minima, p.mttr_dias, p.frecuencia_objetivo_sem
     FROM usuarios u
     JOIN perfiles_adherencia p ON p.usuario_id = u.id
     WHERE u.rol = 'ALUMNO' AND u.activo = TRUE
     ORDER BY u.id ASC`
  );

  const sanitizedReport = {
    generadoEnUtc: report.generadoEnUtc,
    anonimizado: true,
    rlsStatus: report.telemetria.rlsStatus,
    dbLatencyMs: report.telemetria.dbLatencyMs,
    usuariosResumen: report.telemetria.usuarios,
    adherenciaGlobal: report.adherenciaGlobal,
    barreras: report.barreras,
    anomalias: report.anomalias,
    seguridad24h: report.telemetria.seguridad24h,
    cohorteAnonimizada: anonProfiles.map((r) => ({
      ref: `ALU-${r.alumno_ref}`,
      arquetipo: r.arquetipo_key,
      riesgo: r.alerta_riesgo,
      adherenciaPct: Number(r.score_adherencia || 0),
      tsvmPct: Number(r.tasa_salvataje_minima || 0),
      mttrDias: Number(r.mttr_dias || 0),
      frecuenciaObjetivo: Number(r.frecuencia_objetivo_sem || 3)
    }))
  };

  if (String(format).toLowerCase() === 'csv') {
    const header = 'ref,arquetipo,riesgo,adherencia_pct,tsvm_pct,mttr_dias,frecuencia_objetivo';
    const lines = sanitizedReport.cohorteAnonimizada.map(
      (r) => `${r.ref},${r.arquetipo},${r.riesgo},${r.adherenciaPct},${r.tsvmPct},${r.mttrDias},${r.frecuenciaObjetivo}`
    );
    return {
      contentType: 'text/csv; charset=utf-8',
      filename: `entrenhabitos-reporte-${new Date().toISOString().slice(0, 10)}.csv`,
      body: [header, ...lines].join('\n')
    };
  }

  return {
    contentType: 'application/json; charset=utf-8',
    filename: `entrenhabitos-reporte-${new Date().toISOString().slice(0, 10)}.json`,
    body: JSON.stringify(sanitizedReport, null, 2)
  };
}

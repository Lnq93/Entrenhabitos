export function sanitizeAuditDetail(text) {
  if (!text) return '';
  return String(text)
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/postgresql:\/\/[^\s]+/gi, 'postgresql://[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
}

export function sanitizeAuditPath(rawUrl) {
  if (!rawUrl) return '/';
  const noQuery = String(rawUrl).split('?')[0];
  return noQuery.slice(0, 200) || '/';
}

export function getRequestClientInfo(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  const rawIp = Array.isArray(xff) ? xff[0] : (xff || req?.ip || req?.socket?.remoteAddress || '');
  const ipOrigen = String(rawIp).split(',')[0].trim().slice(0, 80) || null;
  const userAgent = String(req?.headers?.['user-agent'] || '').trim().slice(0, 255) || null;
  return { ipOrigen, userAgent };
}

export async function recordSecurityEvent(
  db,
  {
    nivel = 'INFO',
    codigoEvento = 'SECURITY_EVENT',
    metodo = 'GET',
    ruta = '/',
    statusHttp = 200,
    usuarioId = null,
    rolActor = null,
    ipOrigen = null,
    userAgent = null,
    detalle = ''
  }
) {
  if (!db) return null;
  const safeNivel = ['INFO', 'WARN', 'ERROR', 'CRITICAL'].includes(nivel) ? nivel : 'INFO';
  const safeCodigo = String(codigoEvento || 'SECURITY_EVENT').trim().slice(0, 60) || 'SECURITY_EVENT';
  const safeMetodo = String(metodo || 'GET').toUpperCase().slice(0, 10);
  const safeRuta = sanitizeAuditPath(ruta);
  const safeStatus = Number.isFinite(Number(statusHttp)) ? Number(statusHttp) : 500;
  const safeRol = rolActor ? String(rolActor).slice(0, 20) : null;
  const safeIp = ipOrigen ? String(ipOrigen).slice(0, 80) : null;
  const safeUa = userAgent ? String(userAgent).slice(0, 255) : null;
  const safeDetalle = sanitizeAuditDetail(detalle) || null;

  try {
    const { rows } = await db.query(
      `INSERT INTO logs_seguridad_auditoria (
         nivel, codigo_evento, metodo, ruta, status_http, usuario_id,
         rol_actor, ip_origen, user_agent, detalle_sanitizado
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, nivel, codigo_evento, metodo, ruta, status_http, creado_en`,
      [safeNivel, safeCodigo, safeMetodo, safeRuta, safeStatus, usuarioId, safeRol, safeIp, safeUa, safeDetalle]
    );
    return rows[0] || null;
  } catch {
    // La auditoria nunca debe bloquear ni colapsar el flujo principal HTTP
    return null;
  }
}

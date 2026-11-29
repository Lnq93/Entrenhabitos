import { getConfig } from '../config/env.js';
import { getExecutiveReport } from './adminService.js';
import { recordSecurityEvent } from './auditService.js';
import { sendTransactionalEmail } from './emailService.js';

/**
 * Auditoria automatica diaria: verifica PostgreSQL, RLS 100%, anomalias 24h y plazos legales,
 * deja traza en logs_seguridad_auditoria y envia resumen al ADMIN si el transporte esta configurado.
 */
export async function runDailyAudit(db) {
  const config = getConfig();
  const report = await getExecutiveReport(db);
  const { telemetria, adherenciaGlobal, anomalias, plazosLegales } = report;

  const hasCritical = anomalias.some((a) => a.nivel === 'critical');
  const hasWarn = anomalias.some((a) => a.nivel === 'warn');
  const nivel = hasCritical ? 'CRITICAL' : hasWarn ? 'WARN' : 'INFO';

  const summaryText = [
    `DB=${telemetria.dbEngine} (${telemetria.dbLatencyMs}ms)`,
    `RLS=${telemetria.rlsStatus.tablasConRls}/${telemetria.rlsStatus.totalTablas}`,
    `Adherencia=${adherenciaGlobal.adherenciaMedia}%`,
    `401=${telemetria.seguridad24h.fallosAuth401}`,
    `403=${telemetria.seguridad24h.rechazosRbac403}`,
    `5xx=${telemetria.seguridad24h.errores5xx}`,
    `PendientesLegales=${plazosLegales.length}`
  ].join(' | ');

  await recordSecurityEvent(db, {
    nivel,
    codigoEvento: 'DAILY_AUDIT_SUMMARY',
    metodo: 'CRON',
    ruta: '/.netlify/functions/daily-audit',
    statusHttp: 200,
    rolActor: 'SYSTEM',
    detalle: summaryText
  });

  const mailResult = await sendTransactionalEmail({
    to: config.adminEmail,
    subject: `[Entrenhábitos] Reporte Diario (${nivel}) — RLS ${telemetria.rlsStatus.tablasConRls}/${telemetria.rlsStatus.totalTablas}`,
    text: `Resumen operativo diario (${report.generadoEnUtc}):\n${summaryText}\n\nAnomalias:\n${anomalias
      .map((a) => `- [${a.nivel.toUpperCase()}] ${a.mensaje}`)
      .join('\n')}`
  });

  return {
    ok: true,
    nivel,
    summaryText,
    mailResult,
    report
  };
}

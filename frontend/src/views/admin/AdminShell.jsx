import { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  Activity,
  Scale,
  KeyRound,
  RefreshCw,
  LogOut,
  ArrowRightLeft,
  ShieldCheck,
  Database,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Users,
  BarChart3,
  Download,
  ShieldOff,
  Mail,
  Bell
} from 'lucide-react';
import {
  assignAdminUserCoach,
  changeAdminPassword,
  downloadAdminReport,
  getAdminExecutiveReport,
  getAdminLegalAudit,
  getAdminSecurityLogs,
  getAdminTelemetry,
  getAdminUsers,
  revokeAdminUserSessions,
  setStoredToken,
  updateAdminLegalRequest,
  updateAdminUserStatus
} from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDirectionalTab } from '../../hooks/useDirectionalTab.js';
import { DashboardSkeleton } from '../../components/Skeleton.jsx';

const TABS = [
  { id: 'telemetria', label: 'Telemetría', icon: Activity },
  { id: 'reportes', label: 'Reportes', icon: BarChart3 },
  { id: 'logs', label: 'Seguridad', icon: ShieldAlert },
  { id: 'legal', label: 'ARCO', icon: Scale },
  { id: 'clave', label: 'Cuenta', icon: KeyRound }
];

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-AR', {
      dateStyle: 'short',
      timeStyle: 'medium'
    });
  } catch {
    return String(iso);
  }
}

export function AdminShell({
  onSwitchToCoach,
  onOpenTrustCenter,
  appVersion,
  appBuildId,
  onCheckUpdates
}) {
  const { user, logout } = useAuth();
  const { tab, selectTab, tabMotionClass } = useDirectionalTab(TABS, 'telemetria');
  const [telemetry, setTelemetry] = useState(null);
  const [execReport, setExecReport] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [legalAudit, setLegalAudit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [execBusyId, setExecBusyId] = useState(null);
  const [execNotice, setExecNotice] = useState('');

  // Filtros de logs
  const [statusFilter, setStatusFilter] = useState('');
  const [eventFilter, setEventFilter] = useState('');

  // Actualizaciones manuales
  const [updateCheckMsg, setUpdateCheckMsg] = useState('');

  // Gestion solicitudes legales
  const [requestBusyId, setRequestBusyId] = useState(null);
  const [legalNotice, setLegalNotice] = useState('');

  // Cambio de contraseña admin
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdStatus, setPwdStatus] = useState({ busy: false, type: '', message: '' });

  const loadTelemetryAndLegal = useCallback(async () => {
    setError('');
    try {
      const [telRes, auditRes, execRes, usersRes] = await Promise.all([
        getAdminTelemetry(),
        getAdminLegalAudit(50),
        getAdminExecutiveReport(),
        getAdminUsers()
      ]);
      setTelemetry(telRes);
      setLegalAudit(auditRes);
      setExecReport(execRes);
      setAdminUsers(usersRes.users || []);
    } catch (err) {
      setError(err.message || 'No se pudo cargar la Torre de Control ADMIN');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      const res = await getAdminSecurityLogs({
        statusMin: statusFilter,
        codigoEvento: eventFilter,
        limit: 80
      });
      setLogs(res.logs || []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los logs de seguridad');
    }
  }, [statusFilter, eventFilter]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadTelemetryAndLegal(), loadLogs()]);
  }, [loadTelemetryAndLegal, loadLogs]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleRequestAction = async (requestId, estado) => {
    setRequestBusyId(requestId);
    setLegalNotice('');
    try {
      const res = await updateAdminLegalRequest(requestId, { estado });
      setLegalNotice(`Trámite ${res.solicitud.codigo_tramite} actualizado a "${res.solicitud.estado}".`);
      await Promise.all([loadTelemetryAndLegal(), loadLogs()]);
    } catch (err) {
      setLegalNotice(err.message || 'Error al actualizar solicitud legal');
    } finally {
      setRequestBusyId(null);
    }
  };

  const handleCheckUpdateClick = async () => {
    setUpdateCheckMsg('Verificando versión publicada...');
    const result = await onCheckUpdates?.({ ignoreDeferred: true });
    if (result?.hasUpdate) {
      setUpdateCheckMsg('¡Se detectó una nueva versión! Mirá el aviso superior para instalar.');
    } else if (result?.checked) {
      setUpdateCheckMsg('Estás ejecutando la última compilación disponible.');
    } else {
      setUpdateCheckMsg('Verificación automática activa en builds de producción (Netlify).');
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdStatus({ busy: false, type: 'error', message: 'La confirmación no coincide con la nueva contraseña.' });
      return;
    }
    setPwdStatus({ busy: true, type: '', message: '' });
    try {
      const res = await changeAdminPassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword
      });
      if (res?.token) {
        setStoredToken(res.token);
      }
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdStatus({
        busy: false,
        type: 'ok',
        message: 'Contraseña de administrador rotada y evento registrado en auditoría.'
      });
      await loadLogs();
    } catch (err) {
      setPwdStatus({ busy: false, type: 'error', message: err.message || 'No se pudo cambiar la contraseña' });
    }
  };

  const handleRevokeUserSessions = async (userId) => {
    setExecBusyId(userId);
    setExecNotice('');
    try {
      const res = await revokeAdminUserSessions(userId);
      setExecNotice(`Sesiones revocadas para usuario #${userId} (token v${res.tokenVersion}).`);
      await Promise.all([loadTelemetryAndLegal(), loadLogs()]);
    } catch (err) {
      setExecNotice(err.message || 'No se pudieron revocar sesiones.');
    } finally {
      setExecBusyId(null);
    }
  };

  const handleAssignCoach = async (userId, rawCoachId) => {
    setExecBusyId(userId);
    setExecNotice('');
    try {
      await assignAdminUserCoach(userId, rawCoachId ? Number(rawCoachId) : null);
      setExecNotice(`Coach actualizado para alumno #${userId}.`);
      await Promise.all([loadTelemetryAndLegal(), loadLogs()]);
    } catch (err) {
      setExecNotice(err.message || 'No se pudo reasignar el coach.');
    } finally {
      setExecBusyId(null);
    }
  };

  const handleToggleUserStatus = async (userId, nextActive) => {
    setExecBusyId(userId);
    setExecNotice('');
    try {
      await updateAdminUserStatus(userId, nextActive);
      setExecNotice(`Usuario #${userId} ${nextActive ? 'reactivado' : 'suspendido'}.`);
      await Promise.all([loadTelemetryAndLegal(), loadLogs()]);
    } catch (err) {
      setExecNotice(err.message || 'No se pudo cambiar el estado del usuario.');
    } finally {
      setExecBusyId(null);
    }
  };

  const handleExportReport = async (format) => {
    setExecNotice('');
    try {
      const { text, filename } = await downloadAdminReport(format);
      const blob = new Blob([text], {
        type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      setExecNotice(`Reporte ${format.toUpperCase()} anonimizado descargado.`);
    } catch (err) {
      setExecNotice(err.message || 'Error descargando reporte.');
    }
  };

  const pendingLegalCount = telemetry?.legal?.solicitudesPendientes || 0;
  const alerts24h =
    (telemetry?.seguridad24h?.fallosAuth401 || 0) +
    (telemetry?.seguridad24h?.rechazosRbac403 || 0) +
    (telemetry?.seguridad24h?.rateLimited429 || 0) +
    (telemetry?.seguridad24h?.errores5xx || 0);

  return (
    <div className="min-h-dvh flex flex-col md:flex-row">
      {/* Sidebar Desktop ADMIN */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800 bg-slate-950/95 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-white font-black">
              🛡️
            </span>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-white">TORRE DE CONTROL</div>
              <div className="text-[11px] text-violet-300 font-semibold">Módulo Privado ADMIN</div>
            </div>
          </div>

          <nav className="space-y-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTab(t.id)}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    <span>{t.label}</span>
                  </span>
                  {t.id === 'logs' && alerts24h > 0 && (
                    <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      {alerts24h}
                    </span>
                  )}
                  {t.id === 'legal' && pendingLegalCount > 0 && (
                    <span className="rounded-full bg-cyan-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      {pendingLegalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2.5 px-2 pb-2">
            <span className="text-xl">{user?.avatar || '🛡️'}</span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-100">{user?.nombre}</p>
              <p className="truncate text-[11px] text-violet-300">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('privacidad')}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-400/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" /> Centro Legal AR
          </button>
          <button
            type="button"
            onClick={onSwitchToCoach}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-violet-400/50"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-violet-300" /> Ver Panel Coach
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 pb-16 md:pb-8 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
          <div className="px-4 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-sm md:text-base font-extrabold text-white truncate">
                ADMIN • Torre de Control
              </h1>
              <p className="text-[11px] text-violet-300 truncate">
                RLS {telemetry?.rlsStatus?.tablasConRls ?? '-'}/{telemetry?.rlsStatus?.totalTablas ?? '-'} ·{' '}
                {telemetry?.dbEngine || 'pg'} ({telemetry?.dbLatencyMs ?? '-'} ms)
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={refreshAll}
                className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
                title="Actualizar"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onSwitchToCoach}
                className="md:hidden inline-flex items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/15 px-2.5 py-1.5 text-xs font-bold text-violet-200"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" /> Coach
              </button>
              <button
                type="button"
                onClick={logout}
                className="md:hidden rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:text-red-300"
                title="Salir"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <nav className="md:hidden grid grid-cols-5 border-t border-slate-800/80 bg-slate-950/90">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTab(t.id)}
                  className={`relative flex flex-col items-center justify-center py-2 text-[10px] font-bold border-b-2 transition-all duration-200 ${
                    active
                      ? 'text-violet-300 border-violet-400 bg-violet-500/10'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 mb-0.5" />
                  <span className="truncate max-w-full px-1">{t.label}</span>
                  {t.id === 'logs' && alerts24h > 0 && (
                    <span className="absolute top-1.5 right-4 h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto space-y-5">
          {loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200">
              {error}
            </div>
          ) : (
            <div key={tab} className={tabMotionClass}>
              {/* TAB 1: TELEMETRIA Y SALUD */}
              {tab === 'telemetria' && telemetry && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Base de Datos</span>
                        <Database className="h-4 w-4 text-cyan-400" />
                      </div>
                      <p className="text-xl font-black text-white">{telemetry.dbLatencyMs} ms</p>
                      <p className="text-[11px] text-lime-300 mt-1">
                        RLS {telemetry.rlsStatus.tablasConRls}/{telemetry.rlsStatus.totalTablas}{' '}
                        {telemetry.rlsStatus.todasProtegidas ? 'Blindadas' : 'Revisar'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Usuarios Activos</span>
                        <Users className="h-4 w-4 text-lime-400" />
                      </div>
                      <p className="text-xl font-black text-white">{telemetry.usuarios.total}</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Reales: {telemetry.usuarios.alumnosReales} · Demo: {telemetry.usuarios.alumnosDemo} · Coach:{' '}
                        {telemetry.usuarios.coaches}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Eventos Seg. (24h)</span>
                        <ShieldAlert className="h-4 w-4 text-amber-400" />
                      </div>
                      <p className="text-xl font-black text-white">{telemetry.seguridad24h.total24h}</p>
                      <p className="text-[11px] text-amber-300 mt-1">
                        401: {telemetry.seguridad24h.fallosAuth401} · 403: {telemetry.seguridad24h.rechazosRbac403} ·
                        5xx: {telemetry.seguridad24h.errores5xx}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Cumplimiento Legal</span>
                        <Scale className="h-4 w-4 text-violet-300" />
                      </div>
                      <p className="text-xl font-black text-white">{telemetry.legal.consentimientosTotal}</p>
                      <p className="text-[11px] text-cyan-300 mt-1">
                        Consentimientos · Pendientes: {telemetry.legal.solicitudesPendientes}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
                      <h2 className="text-sm font-extrabold text-white">Actividad del Sistema</h2>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                          <div className="text-lg font-black text-lime-300">{telemetry.actividad.checkinsTotal}</div>
                          <div className="text-slate-400">Check-ins</div>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                          <div className="text-lg font-black text-cyan-300">{telemetry.actividad.entrevistasTotal}</div>
                          <div className="text-slate-400">Entrevistas 1-a-1</div>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                          <div className="text-lg font-black text-violet-300">
                            {telemetry.actividad.prescripcionesTotal}
                          </div>
                          <div className="text-slate-400">Prescripciones</div>
                        </div>
                      </div>
                      <div className="text-xs text-slate-400 pt-1">
                        Semáforo cohorte — Verde:{' '}
                        <strong className="text-lime-300">{telemetry.riesgoCohorte.verde}</strong> · Amarillo:{' '}
                        <strong className="text-amber-300">{telemetry.riesgoCohorte.amarillo}</strong> · Rojo:{' '}
                        <strong className="text-red-300">{telemetry.riesgoCohorte.rojo}</strong>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-extrabold text-white">Versión PWA y Actualizaciones</h2>
                        <Sparkles className="h-4 w-4 text-lime-400" />
                      </div>
                      <p className="text-xs text-slate-300">
                        Versión: <strong className="text-white">v{appVersion}</strong> · Build:{' '}
                        <code className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-cyan-300">
                          {appBuildId}
                        </code>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Los usuarios reciben aviso con opción «Instalar ahora» o «Luego» cuando publicás un build nuevo.
                      </p>
                      <button
                        type="button"
                        onClick={handleCheckUpdateClick}
                        className="inline-flex items-center gap-2 rounded-xl border border-lime-500/40 bg-lime-500/10 px-3.5 py-2 text-xs font-bold text-lime-300 hover:bg-lime-500/20"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Buscar actualizaciones ahora
                      </button>
                      {updateCheckMsg && <p className="text-xs text-cyan-200">{updateCheckMsg}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 1B: REPORTES EJECUTIVOS, ANOMALIAS Y GESTION MULTI-COACH */}
              {tab === 'reportes' && execReport && (
                <div className="space-y-5 animate-fade-up">
                  {execNotice && (
                    <div className="rounded-xl border border-lime-500/40 bg-lime-500/10 px-4 py-2.5 text-xs text-lime-200 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" /> {execNotice}
                    </div>
                  )}

                  {/* Anomalias en tiempo real + Exportacion */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-extrabold text-white">Alertas y Postura en Vivo</h2>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleExportReport('csv')}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-lime-400"
                        >
                          <Download className="h-3.5 w-3.5 text-lime-400" /> CSV Anonimizado
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportReport('json')}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-cyan-400"
                        >
                          <Download className="h-3.5 w-3.5 text-cyan-400" /> JSON Anonimizado
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      {execReport.anomalias.map((a, idx) => (
                        <div
                          key={idx}
                          className={`rounded-xl border p-3 flex items-start gap-2 ${
                            a.nivel === 'critical'
                              ? 'border-red-500/40 bg-red-500/10 text-red-200'
                              : a.nivel === 'warn'
                                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                                : 'border-lime-500/35 bg-lime-500/10 text-lime-200'
                          }`}
                        >
                          {a.nivel === 'ok' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="font-bold">{a.codigo}</div>
                            <p className="opacity-90">{a.mensaje}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* KPIs ejecutivos globales + Estado servicios externos */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                      <span className="text-[11px] text-slate-400">Adherencia Global</span>
                      <p className="text-xl font-black text-lime-400 mt-1">
                        {execReport.adherenciaGlobal.adherenciaMedia}%
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        TSVM {execReport.adherenciaGlobal.tsvmMedio}% · MTTR {execReport.adherenciaGlobal.mttrMedio}d
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                      <span className="text-[11px] text-slate-400">Check-ins 7d / 30d</span>
                      <p className="text-xl font-black text-cyan-400 mt-1">
                        {execReport.adherenciaGlobal.checkins7d} / {execReport.adherenciaGlobal.checkins30d}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Ideales {execReport.adherenciaGlobal.ideales30d} · Mínimas {execReport.adherenciaGlobal.minimas30d}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Correo Cron / Auth</span>
                        <Mail className="h-3.5 w-3.5 text-cyan-400" />
                      </div>
                      <p className="text-sm font-extrabold text-white mt-2">
                        {execReport.serviciosExternos.email.enabled
                          ? `Activo (${execReport.serviciosExternos.email.provider})`
                          : 'Pendiente de clave'}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Demo: {execReport.serviciosExternos.demoModeEnabled ? 'ON' : 'OFF'}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Web Push VAPID</span>
                        <Bell className="h-3.5 w-3.5 text-amber-400" />
                      </div>
                      <p className="text-sm font-extrabold text-white mt-2">
                        {execReport.serviciosExternos.vapid.enabled ? 'Llaves activas' : 'Sin llaves VAPID'}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Coaches: {execReport.coaches.length}
                      </p>
                    </div>
                  </div>

                  {/* Barreras globales + Semaforo SLA legal */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Distribución de Barreras
                      </h3>
                      {execReport.barreras.length === 0 ? (
                        <p className="text-xs text-slate-400">Sin barreras registradas.</p>
                      ) : (
                        execReport.barreras.map((b) => (
                          <div key={b.id} className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-200">{b.icono} {b.nombre}</span>
                              <span className="text-slate-400 font-bold">{b.cantidad} ({b.porcentaje}%)</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full bg-amber-400" style={{ width: `${b.porcentaje}%` }} />
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Semáforo SLA Legal ({execReport.plazosLegales.length} pendientes)
                      </h3>
                      {execReport.plazosLegales.length === 0 ? (
                        <p className="text-xs text-lime-300">Sin trámites legales pendientes de cierre.</p>
                      ) : (
                        execReport.plazosLegales.map((p) => (
                          <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs">
                            <div>
                              <span className="font-mono font-bold text-white">{p.codigoTramite}</span>
                              <span className="ml-2 text-slate-400">{p.tipo}</span>
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                p.semaforo === 'rojo'
                                  ? 'bg-red-500/20 text-red-300'
                                  : p.semaforo === 'amarillo'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-lime-500/20 text-lime-300'
                              }`}
                            >
                              {p.horasRestantes > 0 ? `${p.horasRestantes}h rest.` : 'Vencido'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Gestion usuarios, multi-coach y revocacion de sesiones */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                      Gestión de Usuarios, Coaches y Sesiones ({adminUsers.length})
                    </h3>
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {adminUsers.map((u) => (
                        <div
                          key={u.id}
                          className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white">{u.nombre}</span>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                                {u.rol}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">tv={u.tokenVersion}</span>
                              {!u.activo && (
                                <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                                  SUSPENDIDO
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {u.rol === 'ALUMNO' && (
                              <select
                                aria-label={`Coach para ${u.nombre}`}
                                disabled={execBusyId === u.id}
                                value={u.coachAsignadoId || ''}
                                onChange={(e) => handleAssignCoach(u.id, e.target.value)}
                                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                              >
                                <option value="">Sin coach</option>
                                {execReport.coaches.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.nombre}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              disabled={execBusyId === u.id}
                              onClick={() => handleRevokeUserSessions(u.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20"
                            >
                              <ShieldOff className="h-3 w-3" /> Revocar sesiones
                            </button>
                            {u.id !== user?.id && (
                              <button
                                type="button"
                                disabled={execBusyId === u.id}
                                onClick={() => handleToggleUserStatus(u.id, !u.activo)}
                                className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-red-400"
                              >
                                {u.activo ? 'Suspender' : 'Reactivar'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LOGS DE SEGURIDAD */}
              {tab === 'logs' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 flex flex-wrap items-center gap-2.5">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    >
                      <option value="">Todos los HTTP Status</option>
                      <option value="401">Solo errores ≥ 401</option>
                      <option value="403">Solo bloqueos ≥ 403</option>
                      <option value="429">Solo rate limit ≥ 429</option>
                      <option value="500">Solo internos ≥ 500</option>
                    </select>
                    <input
                      type="text"
                      value={eventFilter}
                      onChange={(e) => setEventFilter(e.target.value)}
                      placeholder="Código (ej. LOGIN_FAILED, RBAC_FORBIDDEN)"
                      className="flex-1 min-w-[200px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={loadLogs}
                      className="rounded-xl bg-violet-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-violet-400"
                    >
                      Filtrar
                    </button>
                  </div>

                  <div className="space-y-2">
                    {logs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                                log.status_http >= 500
                                  ? 'bg-red-500/20 text-red-300'
                                  : log.status_http >= 400
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-lime-500/20 text-lime-300'
                              }`}
                            >
                              {log.status_http}
                            </span>
                            <span className="font-bold text-white">{log.codigo_evento}</span>
                            <span className="font-mono text-[11px] text-cyan-300">
                              {log.metodo} {log.ruta}
                            </span>
                          </div>
                          <p className="text-slate-300 break-words">{log.detalle_sanitizado || '—'}</p>
                        </div>
                        <div className="text-[11px] text-slate-400 shrink-0 sm:text-right">
                          <div>{formatDateTime(log.creado_en)}</div>
                          <div>
                            {log.rol_actor || 'ANON'} · IP {log.ip_origen || 'N/A'}
                          </div>
                        </div>
                      </div>
                    ))}
                    {logs.length === 0 && (
                      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-center text-xs text-slate-400">
                        Sin eventos registrados con el filtro actual.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: AUDITORIA LEGAL Y SOLICITUDES ARCO */}
              {tab === 'legal' && legalAudit && (
                <div className="space-y-5">
                  {legalNotice && (
                    <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
                      {legalNotice}
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
                    <h2 className="text-sm font-extrabold text-white">
                      Solicitudes ARCO y Botón de Arrepentimiento ({legalAudit.solicitudes.length})
                    </h2>
                    <div className="space-y-2.5">
                      {legalAudit.solicitudes.map((reqItem) => (
                        <div
                          key={reqItem.id}
                          className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-cyan-300">{reqItem.codigo_tramite}</span>
                              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                                {reqItem.tipo}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                  reqItem.estado === 'completada'
                                    ? 'bg-lime-500/20 text-lime-300'
                                    : reqItem.estado === 'en_revision'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-cyan-500/20 text-cyan-300'
                                }`}
                              >
                                {reqItem.estado}
                              </span>
                            </div>
                            <p className="text-slate-300 break-words">{reqItem.detalle}</p>
                            <p className="text-[11px] text-slate-400">
                              Titular: {reqItem.nombre_solicitante || 'Anonimizado / Supresión'} (
                              {reqItem.email_contacto || 'sin correo'}) · {formatDateTime(reqItem.creado_en)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 shrink-0">
                            {reqItem.estado !== 'en_revision' && (
                              <button
                                type="button"
                                disabled={requestBusyId === reqItem.id}
                                onClick={() => handleRequestAction(reqItem.id, 'en_revision')}
                                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                              >
                                En revisión
                              </button>
                            )}
                            {reqItem.estado !== 'completada' && (
                              <button
                                type="button"
                                disabled={requestBusyId === reqItem.id}
                                onClick={() => handleRequestAction(reqItem.id, 'completada')}
                                className="rounded-lg border border-lime-500/40 bg-lime-500/10 px-2.5 py-1.5 text-[11px] font-bold text-lime-200 hover:bg-lime-500/20 disabled:opacity-50"
                              >
                                Completar
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {legalAudit.solicitudes.length === 0 && (
                        <p className="text-xs text-slate-400">No hay solicitudes ARCO ni arrepentimientos registrados.</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
                    <h2 className="text-sm font-extrabold text-white">
                      Últimos Consentimientos Firmados ({legalAudit.consentimientos.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      {legalAudit.consentimientos.map((c) => (
                        <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white truncate">{c.usuario_nombre || 'Usuario'}</span>
                            <span className="text-[10px] font-mono text-lime-300">v{c.version_terminos}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{c.usuario_email}</div>
                          <div className="text-[11px] text-slate-300">
                            Sensibles: {c.acepto_datos_sensibles ? 'Sí' : 'No'} · Cloud Intl:{' '}
                            {c.acepto_transferencia_intl ? 'Sí' : 'No'} · {formatDateTime(c.aceptado_en)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: SEGURIDAD ADMIN (CAMBIO DE CONTRASEÑA) */}
              {tab === 'clave' && (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="max-w-lg rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4"
                >
                  <div>
                    <h2 className="text-sm font-extrabold text-white">Rotar Contraseña de Administrador</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Exige al menos 10 caracteres. Cada rotación queda auditada en la bitácora de seguridad.
                    </p>
                  </div>

                  {pwdStatus.message && (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                        pwdStatus.type === 'error'
                          ? 'border-red-500/40 bg-red-500/10 text-red-200'
                          : 'border-lime-500/40 bg-lime-500/10 text-lime-200'
                      }`}
                    >
                      {pwdStatus.type === 'error' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      )}
                      <span>{pwdStatus.message}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Contraseña actual</label>
                    <input
                      type="password"
                      required
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Nueva contraseña (mín. 10 caracteres)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Confirmar nueva contraseña</label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={pwdForm.confirmPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pwdStatus.busy}
                    className="rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-violet-400 disabled:opacity-60"
                  >
                    {pwdStatus.busy ? 'Guardando...' : 'Actualizar Contraseña ADMIN'}
                  </button>
                </form>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

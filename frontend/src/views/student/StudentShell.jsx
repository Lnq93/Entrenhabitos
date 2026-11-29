import { useCallback, useEffect, useState } from 'react';
import {
  Zap,
  CalendarDays,
  CheckSquare,
  BarChart2,
  ClipboardList,
  ArrowRightLeft,
  LogOut,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import {
  getStudentSummary,
  markPrescriptionRead,
  scheduleInterview,
  sendInterventionFeedback,
  submitCheckIn,
  submitOnboarding,
  updateStudentPlan
} from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { HoyView } from './HoyView.jsx';
import { PlanDualView } from './PlanDualView.jsx';
import { CheckInView } from './CheckInView.jsx';
import { OnboardingView } from './OnboardingView.jsx';
import { ProgressView } from './ProgressView.jsx';

const TABS = [
  { id: 'hoy', label: 'Hoy', icon: Zap },
  { id: 'plan', label: 'Plan Dual', icon: CalendarDays },
  { id: 'checkin', label: 'Check-in', icon: CheckSquare },
  { id: 'progreso', label: 'Progreso', icon: BarChart2 },
  { id: 'onboarding', label: 'Diagnóstico', icon: ClipboardList }
];

export function StudentShell({ onOpenDemoSwitcher, onOpenTrustCenter }) {
  const { user, catalogs, logout } = useAuth();
  const [tab, setTab] = useState('hoy');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkInPreset, setCheckInPreset] = useState(null);

  const loadSummary = useCallback(async () => {
    if (!user?.id) return;
    setError('');
    try {
      const data = await getStudentSummary(user.id);
      setSummary(data);
    } catch (err) {
      setError(err.message || 'No se pudo cargar tu resumen');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    setLoading(true);
    loadSummary();
  }, [loadSummary]);

  const handleQuickPreset = (preset) => {
    setCheckInPreset(preset);
    setTab('checkin');
  };

  const handleCompleteOnboarding = async (answers) => {
    const res = await submitOnboarding(user.id, answers);
    setSummary(res.summary);
    return res;
  };

  const handleUpdatePlan = async (plan) => {
    const updated = await updateStudentPlan(user.id, plan);
    setSummary(updated);
    return updated;
  };

  const handleSubmitCheckIn = async (payload) => {
    const res = await submitCheckIn(user.id, payload);
    setSummary(res.summary);
    return res;
  };

  const handleEvaluateFeedback = async (appliedId, fb) => {
    const res = await sendInterventionFeedback(user.id, appliedId, fb);
    setSummary(res.summary);
    return res;
  };

  const handleMarkPrescriptionRead = async (prescriptionId) => {
    await markPrescriptionRead(user.id, prescriptionId);
    await loadSummary();
  };

  const handleScheduleInterview = async (data) => {
    await scheduleInterview(user.id, data);
    await loadSummary();
  };

  return (
    <div className="min-h-dvh flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800 bg-slate-950/90 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-400 text-slate-950 font-black">
              ⚡
            </span>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-white">ENTRENHÁBITOS</div>
              <div className="text-[11px] text-slate-400">Vista Alumno</div>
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
                  onClick={() => setTab(t.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-lime-400/15 text-lime-300 border border-lime-400/30'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2.5 px-2 pb-2">
            <span className="text-xl">{user?.avatar || '👤'}</span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-100">{user?.nombre}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.profesion || 'Alumno'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('arco')}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-400/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" /> Privacidad, FAQ y ARCO
          </button>
          <button
            type="button"
            onClick={onOpenDemoSwitcher}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-lime-400/50"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-lime-400" /> Cambiar Perfil / Coach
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
        {/* Topbar Movil + Tabs Superiores (evita superposicion con badges inferiores y barra gestual) */}
        <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
          <div className="px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl md:hidden">{user?.avatar || '👤'}</span>
              <div className="min-w-0">
                <h1 className="text-sm md:text-base font-extrabold text-white truncate">
                  {user?.nombre}
                </h1>
                <p className="text-[11px] text-slate-400 truncate">
                  {summary?.perfil?.arquetipo || 'Cargando perfil...'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenTrustCenter?.('arco')}
                className="md:hidden rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-2 text-cyan-300 hover:text-cyan-200"
                title="Privacidad, FAQ y Derechos ARCO"
              >
                <ShieldCheck className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={loadSummary}
                className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
                title="Actualizar"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenDemoSwitcher}
                className="md:hidden inline-flex items-center gap-1 rounded-xl border border-lime-500/40 bg-lime-500/10 px-2.5 py-1.5 text-xs font-bold text-lime-300"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" /> Rol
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
                  onClick={() => setTab(t.id)}
                  className={`flex flex-col items-center justify-center py-2 text-[10px] font-bold border-b-2 transition ${
                    active
                      ? 'text-lime-400 border-lime-400 bg-lime-400/5'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 mb-0.5" />
                  <span className="truncate max-w-full px-1">{t.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-6xl w-full mx-auto">
          {loading ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
              Cargando tu sistema adaptativo...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200">
              {error}
            </div>
          ) : summary ? (
            <>
              {tab === 'hoy' && (
                <HoyView
                  summary={summary}
                  onNavigate={setTab}
                  onQuickCheckInPreset={handleQuickPreset}
                  onMarkRead={handleMarkPrescriptionRead}
                />
              )}
              {tab === 'plan' && (
                <PlanDualView summary={summary} onUpdatePlan={handleUpdatePlan} />
              )}
              {tab === 'checkin' && (
                <CheckInView
                  catalogs={catalogs}
                  preset={checkInPreset}
                  onSubmitCheckIn={handleSubmitCheckIn}
                  onEvaluateFeedback={handleEvaluateFeedback}
                />
              )}
              {tab === 'progreso' && (
                <ProgressView
                  summary={summary}
                  onScheduleInterview={handleScheduleInterview}
                />
              )}
              {tab === 'onboarding' && (
                <OnboardingView
                  catalogs={catalogs}
                  onCompleteOnboarding={handleCompleteOnboarding}
                  onGoToPlan={() => setTab('plan')}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

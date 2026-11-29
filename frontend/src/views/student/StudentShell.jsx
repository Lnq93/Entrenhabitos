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
  ShieldCheck,
  WifiOff
} from 'lucide-react';
import {
  getStudentSummary,
  markPrescriptionRead,
  movePlanToWildcard,
  scheduleInterview,
  sendInterventionFeedback,
  submitCheckIn,
  submitOnboarding,
  updateStudentPlan
} from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDirectionalTab } from '../../hooks/useDirectionalTab.js';
import { AvatarDisplay } from '../../components/AvatarDisplay.jsx';
import { DashboardSkeleton } from '../../components/Skeleton.jsx';
import { enqueueCheckIn, listQueuedCheckIns, removeQueuedCheckIn } from '../../utils/offlineQueue.js';
import { HoyView } from './HoyView.jsx';
import { PlanDualView } from './PlanDualView.jsx';
import { CheckInView } from './CheckInView.jsx';
import { OnboardingView } from './OnboardingView.jsx';
import { ProgressView } from './ProgressView.jsx';

const TABS = [
  { id: 'hoy', label: 'Hoy', icon: Zap },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'checkin', label: 'Registrar', icon: CheckSquare },
  { id: 'progreso', label: 'Progreso', icon: BarChart2 },
  { id: 'onboarding', label: 'Inicio', icon: ClipboardList }
];

export function StudentShell({ onOpenDemoSwitcher, onOpenTrustCenter, onOpenProfile }) {
  const { user, catalogs, logout } = useAuth();
  const { tab, selectTab, tabMotionClass } = useDirectionalTab(TABS, 'hoy');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkInPreset, setCheckInPreset] = useState(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [offlineCount, setOfflineCount] = useState(0);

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

  const flushOfflineQueue = useCallback(async () => {
    if (!user?.id || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    const queued = await listQueuedCheckIns(user.id);
    setOfflineCount(queued.length);
    if (queued.length === 0) return;

    let syncedAny = false;
    for (const item of queued) {
      try {
        await submitCheckIn(user.id, item.payload);
        await removeQueuedCheckIn(item.localId);
        syncedAny = true;
      } catch {
        break;
      }
    }
    const remaining = await listQueuedCheckIns(user.id);
    setOfflineCount(remaining.length);
    if (syncedAny) {
      await loadSummary();
    }
  }, [loadSummary, user?.id]);

  useEffect(() => {
    setLoading(true);
    loadSummary();
    listQueuedCheckIns(user?.id).then((q) => setOfflineCount(q.length));
  }, [loadSummary, user?.id]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => {
      setIsOnline(true);
      flushOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    flushOfflineQueue();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushOfflineQueue]);

  const handleQuickPreset = (preset) => {
    setCheckInPreset(preset);
    selectTab('checkin');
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

  const handleMoveToWildcard = async (fromOrdenDia = null) => {
    const res = await movePlanToWildcard(user.id, fromOrdenDia);
    if (res?.summary) setSummary(res.summary);
    return res;
  };

  const handleSubmitCheckIn = async (payload) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await enqueueCheckIn(user.id, payload);
      const q = await listQueuedCheckIns(user.id);
      setOfflineCount(q.length);
      return { offlineQueued: true };
    }

    try {
      const res = await submitCheckIn(user.id, payload);
      setSummary(res.summary);
      return res;
    } catch (err) {
      if (!err.status) {
        await enqueueCheckIn(user.id, payload);
        const q = await listQueuedCheckIns(user.id);
        setOfflineCount(q.length);
        return { offlineQueued: true };
      }
      throw err;
    }
  };

  const handleTimerComplete = async (elapsedMin) => {
    await handleSubmitCheckIn({
      estado: 'minima',
      barreraId: 'B1_TIME',
      energia: 3,
      dificultad: 2,
      tiempoRealMin: elapsedMin,
      tiempoRegistroSeg: 10,
      modoAdaptado: 'timer_minima'
    });
    selectTab('hoy');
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
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800 bg-slate-950/90 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-400 text-slate-950 font-black">
              ⚡
            </span>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-white">ENTRENHÁBITOS</div>
              <div className="text-[11px] text-slate-400">Mi espacio</div>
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
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-lime-400/15 text-lime-300 border border-lime-400/30 shadow-sm'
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
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-slate-900"
          >
            <AvatarDisplay
              avatarUrl={user?.avatarUrl}
              avatar={user?.avatar}
              nombre={user?.nombre}
              size="sm"
              interactive
              showFlexSalute
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-100">{user?.nombre}</p>
              <p className="truncate text-[11px] text-lime-300">Mi perfil y ajustes</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('arco')}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-400/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" /> Privacidad y Ayuda
          </button>
          {user?.esDemo && (
            <button
              type="button"
              onClick={onOpenDemoSwitcher}
              className="w-full flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-lime-400/50"
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-lime-400" /> Cambiar Perfil
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Salir
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 md:pl-60 pb-16 md:pb-8 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
          <div className="px-4 py-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center gap-2.5 min-w-0 text-left"
              title="Abrir mi perfil"
            >
              <AvatarDisplay
                avatarUrl={user?.avatarUrl}
                avatar={user?.avatar}
                nombre={user?.nombre}
                size="sm"
                interactive
                showFlexSalute
                className="md:hidden"
              />
              <div className="min-w-0">
                <h1 className="text-sm md:text-base font-extrabold text-white truncate">
                  Hola, {user?.nombre?.split(' ')[0]}
                </h1>
                <p className="text-[11px] text-slate-400 truncate">
                  {!isOnline || offlineCount > 0
                    ? `Sin conexión · ${offlineCount} pendiente(s)`
                    : 'Tocá acá para perfil y tema'}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {(!isOnline || offlineCount > 0) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-300">
                  <WifiOff className="h-3 w-3" /> {offlineCount}
                </span>
              )}
              <button
                type="button"
                onClick={loadSummary}
                className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
                title="Actualizar"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              {user?.esDemo && (
                <button
                  type="button"
                  onClick={onOpenDemoSwitcher}
                  className="md:hidden inline-flex items-center gap-1 rounded-xl border border-lime-500/40 bg-lime-500/10 px-2.5 py-1.5 text-xs font-bold text-lime-300"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" /> Rol
                </button>
              )}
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
                  className={`flex flex-col items-center justify-center py-2 text-[10px] font-bold border-b-2 transition-all duration-200 ${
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

        <main className="flex-1 p-4 md:p-6 max-w-5xl w-full mx-auto">
          {loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200">
              {error}
            </div>
          ) : summary ? (
            <div key={tab} className={tabMotionClass}>
              {tab === 'hoy' && (
                <HoyView
                  summary={summary}
                  onNavigate={selectTab}
                  onQuickCheckInPreset={handleQuickPreset}
                  onQuickTimerCheckIn={handleTimerComplete}
                  onMoveToWildcard={handleMoveToWildcard}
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
                  onGoToPlan={() => selectTab('plan')}
                />
              )}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}

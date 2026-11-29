import { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Pin,
  AlertCircle,
  ArrowRight,
  Zap,
  Timer,
  Shuffle,
  SlidersHorizontal
} from 'lucide-react';
import { AdherenceRing } from '../../components/AdherenceRing.jsx';
import { MinimaTimerModal } from '../../components/MinimaTimerModal.jsx';

export function HoyView({
  summary,
  onNavigate,
  onQuickCheckInPreset,
  onQuickTimerCheckIn,
  onMoveToWildcard,
  onMarkRead
}) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [markingId, setMarkingId] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [moveBusy, setMoveBusy] = useState(false);
  const [moveMsg, setMoveMsg] = useState('');

  const { alumno, perfil, metricas, planSemanal, prescripcionesCoach = [] } = summary;
  const days = planSemanal?.dias || [];
  const activeDay = days[selectedDayIdx] || days[0] || null;
  const preferMinimaGlobal = Boolean(planSemanal?.preferirMinima || activeDay?.preferirMinima);

  const handleMarkRead = async (prescriptionId) => {
    setMarkingId(prescriptionId);
    try {
      await onMarkRead(prescriptionId);
    } finally {
      setMarkingId(null);
    }
  };

  const handleMoveWildcard = async () => {
    if (!activeDay || activeDay.esDiaComodin) return;
    setMoveBusy(true);
    setMoveMsg('');
    try {
      const res = await onMoveToWildcard?.(activeDay.ordenDia);
      setMoveMsg(
        res?.toDia ? `Movida a ${res.toDia} (comodín).` : 'Sesión movida a tu día comodín.'
      );
    } catch (err) {
      setMoveMsg(err.message || 'No se pudo mover la sesión.');
    } finally {
      setMoveBusy(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {!perfil?.onboardingCompletado && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-200">Armá tu plan inicial</h3>
              <p className="text-xs text-slate-300">Respondé 5 preguntas cortas y creamos tu semana ideal.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            Empezar <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {prescripcionesCoach.length > 0 && (
        <div className="space-y-2">
          {prescripcionesCoach.slice(0, 2).map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl border p-3.5 ${
                p.fijada
                  ? 'border-cyan-400/50 bg-cyan-950/30'
                  : p.leidaPorAlumno
                    ? 'border-slate-800 bg-slate-900/70'
                    : 'border-lime-400/50 bg-lime-500/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    {p.fijada && <Pin className="h-3.5 w-3.5 text-cyan-300 shrink-0" />}
                    <span>{p.titulo}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-200 leading-relaxed">{p.mensaje}</p>
                </div>
                {!p.leidaPorAlumno ? (
                  <button
                    type="button"
                    disabled={markingId === p.id}
                    onClick={() => handleMarkRead(p.id)}
                    className="shrink-0 rounded-xl border border-lime-400/40 bg-lime-400/15 px-3 py-1 text-[11px] font-bold text-lime-200"
                  >
                    {markingId === p.id ? '...' : 'Entendido'}
                  </button>
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-lime-400 shrink-0" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sesión de hoy */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-lime-400">Hoy</span>
              <h2 className="text-lg font-extrabold text-white">
                {activeDay ? activeDay.nombreSesion : `¡Hola ${alumno.nombre.split(' ')[0]}!`}
              </h2>
            </div>
            {days.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto">
                {days.map((d, idx) => (
                  <button
                    key={d.id || idx}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      idx === selectedDayIdx
                        ? 'bg-lime-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {d.dia.slice(0, 3)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeDay ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="h-4 w-4 text-cyan-400 shrink-0" />
                  <span className="text-slate-200 truncate">
                    <strong>{activeDay.dia}</strong> · {activeDay.bloqueHorario || 'Horario libre'}
                  </span>
                </div>
                {activeDay.esDiaComodin && (
                  <span className="shrink-0 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                    Comodín
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`rounded-xl border p-3.5 ${
                    !preferMinimaGlobal
                      ? 'border-lime-500/40 bg-lime-500/5'
                      : 'border-slate-800 bg-slate-950/40 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-lime-300 mb-1">
                    <span>Plan completo</span>
                    <span>{activeDay.ideal.duracionMin} min</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-100 mb-1.5">{activeDay.ideal.titulo}</p>
                  <ul className="space-y-0.5 text-[11px] text-slate-400">
                    {(activeDay.ideal.ejercicios || []).slice(0, 3).map((ex, i) => (
                      <li key={i} className="truncate">• {ex}</li>
                    ))}
                  </ul>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    preferMinimaGlobal
                      ? 'border-amber-400/60 bg-amber-500/10'
                      : 'border-amber-500/30 bg-amber-500/5'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-amber-300 mb-1">
                    <span>Plan rápido</span>
                    <span>{activeDay.minima.duracionMin} min</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-100 mb-1.5">{activeDay.minima.titulo}</p>
                  <ul className="space-y-0.5 text-[11px] text-slate-400">
                    {(activeDay.minima.ejercicios || []).slice(0, 3).map((ex, i) => (
                      <li key={i} className="truncate">• {ex}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {moveMsg && (
                <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200 animate-pop">
                  {moveMsg}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onQuickCheckInPreset({ estado: 'ideal', modoAdaptado: 'ideal' })}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-lime-400 px-3 py-3 text-xs font-extrabold text-slate-950 hover:bg-lime-300"
                >
                  <Zap className="h-4 w-4" /> Hice el plan
                </button>
                <button
                  type="button"
                  onClick={() => setTimerOpen(true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  <Timer className="h-4 w-4" /> Plan rápido ({activeDay.minima.duracionMin}m)
                </button>
                <button
                  type="button"
                  disabled={moveBusy || activeDay.esDiaComodin}
                  onClick={handleMoveWildcard}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400 disabled:opacity-50"
                >
                  <Shuffle className="h-4 w-4 text-cyan-400" />
                  {activeDay.esDiaComodin ? 'Ya es comodín' : moveBusy ? 'Moviendo...' : 'Mover a comodín'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onQuickCheckInPreset({
                      estado: 'descanso_protegido',
                      modoAdaptado: 'descanso_protegido'
                    })
                  }
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:border-lime-400"
                >
                  <SlidersHorizontal className="h-4 w-4 text-emerald-400" /> Otro / Registrar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Completá tu inicio para ver tu sesión de hoy.</p>
          )}
        </div>

        {/* Tu constancia */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg flex flex-col justify-between gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Tu semana</span>

          <div className="flex items-center gap-5">
            <AdherenceRing
              adherencePct={metricas.tasaAdherencia}
              idealCount={metricas.idealCount}
              minimaCount={metricas.minimaCount}
              missedCount={metricas.missedCount}
            />
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-lime-400" />
                <span className="text-slate-300">Completos: <strong>{metricas.idealCount}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="text-slate-300">Rápidos: <strong>{metricas.minimaCount}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="text-slate-300">Descansos: <strong>{metricas.descansosProtegidosCount || 0}</strong></span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Cada día que te adaptás cuenta igual. Si hoy estás justo de tiempo, probá el botón rápido.
          </p>
        </div>
      </div>

      <MinimaTimerModal
        open={timerOpen}
        day={activeDay}
        onClose={() => setTimerOpen(false)}
        onComplete={async (mins) => {
          setTimerOpen(false);
          await onQuickTimerCheckIn?.(mins);
        }}
      />
    </div>
  );
}

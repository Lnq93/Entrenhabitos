import { useState } from 'react';
import {
  Clock,
  Shield,
  Home,
  Sparkles,
  Leaf,
  CheckCircle2,
  Pin,
  AlertCircle,
  ArrowRight,
  Zap
} from 'lucide-react';
import { AdherenceRing } from '../../components/AdherenceRing.jsx';
import { RiskBadge } from '../../components/RiskBadge.jsx';

export function HoyView({ summary, onNavigate, onQuickCheckInPreset, onMarkRead }) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [markingId, setMarkingId] = useState(null);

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

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Banner si falta completar diagnostico */}
      {!perfil?.onboardingCompletado && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-200">
                Diagnóstico Inicial Pendiente
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Respondé 5 preguntas breves para detectar tu perfil de adherencia y crear tu Plan Dual realista.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition"
          >
            Hacer Diagnóstico <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Prescripciones en vivo del Coach */}
      {prescripcionesCoach.length > 0 && (
        <div className="space-y-2.5">
          {prescripcionesCoach.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl border p-4 transition ${
                p.fijada
                  ? 'border-cyan-400/50 bg-cyan-950/30'
                  : p.leidaPorAlumno
                    ? 'border-slate-800 bg-slate-900/70'
                    : 'border-lime-400/50 bg-lime-500/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.fijada && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                        <Pin className="h-3 w-3" /> FIJADO
                      </span>
                    )}
                    <span className="text-xs font-bold text-white">{p.titulo}</span>
                  </div>
                  <p className="mt-1.5 text-xs md:text-sm text-slate-200 leading-relaxed">{p.mensaje}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {p.coachNombre || 'Tu Coach 1-a-1'}
                    {p.vigenteHasta && ` • Vigente hasta ${new Date(p.vigenteHasta).toLocaleDateString('es-AR')}`}
                  </p>
                </div>
                {!p.leidaPorAlumno ? (
                  <button
                    type="button"
                    disabled={markingId === p.id}
                    onClick={() => handleMarkRead(p.id)}
                    className="shrink-0 rounded-xl border border-lime-400/40 bg-lime-400/15 px-3 py-1.5 text-[11px] font-bold text-lime-200 hover:bg-lime-400/25 transition"
                  >
                    {markingId === p.id ? '...' : 'Marcar leído'}
                  </button>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-lime-400" /> Leído
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Grid adaptativo principal: Mobile 1 col -> Desktop 12 cols */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bloque Izquierdo: Sesion de Hoy + Anclaje + Escape Hatches */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-lime-400">
                  Tu Sesión de Hoy
                </span>
                <h2 className="text-lg md:text-xl font-extrabold text-white">
                  {activeDay ? activeDay.nombreSesion : `¡Hola ${alumno.nombre.split(' ')[0]}!`}
                </h2>
              </div>
              {days.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {days.map((d, idx) => (
                    <button
                      key={d.id || idx}
                      type="button"
                      onClick={() => setSelectedDayIdx(idx)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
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
                {/* Anclaje horario y Dia Comodin */}
                <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Clock className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-slate-100">
                        {activeDay.dia} • {activeDay.bloqueHorario || 'Horario flexible'}
                      </p>
                      <p className="text-xs text-slate-400">
                        Gatillo: {activeDay.gatilloCotidiano || 'Anclado a tu bloque cotidiano'}
                      </p>
                    </div>
                  </div>
                  {activeDay.esDiaComodin && (
                    <span className="self-start sm:self-center rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      🃏 Día Comodín
                    </span>
                  )}
                </div>

                {/* Comparativa rapida Ideal vs Minima */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-3.5 ${
                      !preferMinimaGlobal
                        ? 'border-lime-500/40 bg-lime-500/5'
                        : 'border-slate-800 bg-slate-950/40 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-lime-300 mb-1.5">
                      <span>⚡ Versión Ideal</span>
                      <span>{activeDay.ideal.duracionMin} min</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-100 mb-2">{activeDay.ideal.titulo}</p>
                    <ul className="space-y-1 text-[11px] text-slate-400">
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
                    <div className="flex items-center justify-between text-xs font-bold text-amber-300 mb-1.5">
                      <span>🛡️ Escudo Mínima</span>
                      <span>{activeDay.minima.duracionMin} min</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-100 mb-2">{activeDay.minima.titulo}</p>
                    <ul className="space-y-1 text-[11px] text-slate-400">
                      {(activeDay.minima.ejercicios || []).slice(0, 3).map((ex, i) => (
                        <li key={i} className="truncate">• {ex}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Escape Hatches: Adaptar Sesion Hoy */}
                <div>
                  <p className="text-xs font-bold text-slate-300 mb-2">
                    Adaptar sesión hoy (sin culpa, 1 toque):
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickCheckInPreset({ estado: 'ideal', modoAdaptado: 'ideal' })}
                      className="flex items-center justify-center gap-2 rounded-xl bg-lime-400 px-3 py-3 text-xs font-extrabold text-slate-950 hover:bg-lime-300 transition"
                    >
                      <Zap className="h-4 w-4" /> Hice Ideal
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onQuickCheckInPreset({
                          estado: 'minima',
                          barreraId: 'B1_TIME',
                          modoAdaptado: 'escudo_tiempo'
                        })
                      }
                      className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25 transition"
                    >
                      <Shield className="h-4 w-4" /> Escudo 18m
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onQuickCheckInPreset({
                          estado: 'minima',
                          barreraId: 'B2_ENERGY',
                          modoAdaptado: 'casa_15m'
                        })
                      }
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
                    >
                      <Home className="h-4 w-4 text-cyan-400" /> En Casa 15m
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onQuickCheckInPreset({
                          estado: 'descanso_protegido',
                          modoAdaptado: 'descanso_protegido'
                        })
                      }
                      className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition"
                    >
                      <Leaf className="h-4 w-4" /> Descanso Protegido
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Completá el Diagnóstico Inicial para generar tu primer Plan Dual semanal.
              </p>
            )}
          </div>
        </div>

        {/* Bloque Derecho: Anillo Dual y Estado Conductual */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Consistencia Resiliente
              </span>
              <RiskBadge risk={metricas.alertaRiesgo} />
            </div>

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
                  <span className="text-slate-300">Ideales: <strong>{metricas.idealCount}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="text-slate-300">Salvadas (Mínima): <strong>{metricas.minimaCount}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="text-slate-300">Descansos protegidos: <strong>{metricas.descansosProtegidosCount || 0}</strong></span>
                </div>
                <div className="pt-1 text-slate-400">
                  Retorno MTTR: <strong className="text-slate-100">{metricas.mttrDias} días</strong>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 mb-1">
                <Sparkles className="h-3.5 w-3.5" /> Perfil: {perfil?.arquetipo}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{perfil?.hipotesis}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

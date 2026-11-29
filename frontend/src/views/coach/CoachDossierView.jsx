import { useState } from 'react';
import {
  Send,
  Shield,
  Target,
  Handshake,
  Clock,
  CheckCircle2,
  Eye
} from 'lucide-react';
import { AdherenceRing } from '../../components/AdherenceRing.jsx';
import { AvatarDisplay } from '../../components/AvatarDisplay.jsx';
import { RiskBadge } from '../../components/RiskBadge.jsx';

export function CoachDossierView({ dossier, onApplyPrescription }) {
  const [note, setNote] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [feedback, setFeedback] = useState('');

  if (!dossier) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-400">
        Seleccioná un alumno en el Semáforo para abrir su Ficha 360°.
      </div>
    );
  }

  const {
    alumno,
    perfil,
    metricas,
    planSemanal,
    historialCheckins = [],
    prescripcionesCoach = []
  } = dossier;

  const triggerPrescription = async (tipo, extra = {}) => {
    setBusyAction(tipo);
    setFeedback('');
    try {
      await onApplyPrescription(alumno.id, {
        tipo,
        ...(note.trim() ? { mensaje: note.trim() } : {}),
        ...extra
      });
      setFeedback('Intervención aplicada y persistida en el perfil del alumno.');
      setNote('');
    } catch (err) {
      setFeedback(err.message || 'No se pudo aplicar la intervención');
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Cabecera Alumno */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <AvatarDisplay
              avatarUrl={alumno.avatarUrl}
              avatar={alumno.avatar}
              nombre={alumno.nombre}
              size="lg"
              interactive
              showFlexSalute
              greetKey={alumno.id}
            />
            <div>
              <h3 className="text-base md:text-lg font-extrabold text-white">{alumno.nombre}</h3>
              <p className="text-xs text-slate-400">
                {alumno.profesion || 'Alumno'} • {perfil?.arquetipo}
              </p>
            </div>
          </div>
          <RiskBadge risk={metricas.alertaRiesgo} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <AdherenceRing
            adherencePct={metricas.tasaAdherencia}
            idealCount={metricas.idealCount}
            minimaCount={metricas.minimaCount}
            missedCount={metricas.missedCount}
            size={96}
          />
          <div className="grid grid-cols-3 gap-2 flex-1 text-xs">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <span className="text-slate-400 block text-[10px]">Salvataje Mínima</span>
              <strong className="text-amber-300 text-sm">{metricas.tasaSalvatajeMinima}%</strong>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <span className="text-slate-400 block text-[10px]">Retorno MTTR</span>
              <strong className="text-cyan-300 text-sm">{metricas.mttrDias}d</strong>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <span className="text-slate-400 block text-[10px]">Objetivo Sem.</span>
              <strong className="text-lime-300 text-sm">
                {planSemanal?.frecuenciaObjetivo || perfil?.frecuenciaObjetivo || 3} días
              </strong>
            </div>
          </div>
        </div>

        <p className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs text-slate-300 leading-relaxed">
          <strong className="text-cyan-300">Hipótesis:</strong> {perfil?.hipotesis}
        </p>
      </div>

      {/* Intervenciones en vivo Coach -> Alumno */}
      <div className="rounded-2xl border border-cyan-500/35 bg-slate-900 p-5 space-y-3">
        <div>
          <h4 className="text-sm font-extrabold text-white">Intervenciones en Vivo (Coach → Alumno)</h4>
          <p className="text-xs text-slate-400">
            Cada acción impacta directo en la pantalla principal y el Plan Dual del alumno.
          </p>
        </div>

        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Nota opcional personalizada (si se deja vacío, usa la plantilla empática predeterminada)..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={() => triggerPrescription('MENSAJE_RESCATE')}
            className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-3 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 transition disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" /> Mensaje de Rescate
          </button>
          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={() => triggerPrescription('SEMANA_DESCARGA')}
            className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 transition disabled:opacity-60"
          >
            <Shield className="h-3.5 w-3.5" /> Recetar Semana Descarga
          </button>
          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={() => triggerPrescription('CALIBRAR_FRECUENCIA', { frecuenciaObjetivo: 2 })}
            className="flex items-center justify-center gap-2 rounded-xl border border-lime-400/40 bg-lime-500/15 px-3 py-2.5 text-xs font-bold text-lime-200 hover:bg-lime-500/25 transition disabled:opacity-60"
          >
            <Target className="h-3.5 w-3.5" /> Calibrar a 2 Días Blindados
          </button>
          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={() => triggerPrescription('ACUERDO_1A1')}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-100 hover:bg-slate-700 transition disabled:opacity-60"
          >
            <Handshake className="h-3.5 w-3.5" /> Fijar Acuerdo Quincenal
          </button>
        </div>

        {feedback && (
          <div className="rounded-xl border border-lime-500/40 bg-lime-500/10 px-3 py-2 text-xs text-lime-200 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {feedback}
          </div>
        )}
      </div>

      {/* Prescripciones activas + Plan Dual Anclado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2.5">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Prescripciones Recientes
          </h5>
          {prescripcionesCoach.length === 0 ? (
            <p className="text-xs text-slate-500">Sin prescripciones enviadas.</p>
          ) : (
            prescripcionesCoach.slice(0, 4).map((p) => (
              <div key={p.id} className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-100 truncate">{p.titulo}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold shrink-0 ${
                      p.leidaPorAlumno ? 'text-lime-400' : 'text-amber-300'
                    }`}
                  >
                    <Eye className="h-3 w-3" /> {p.leidaPorAlumno ? 'Leído' : 'Pendiente'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{p.mensaje}</p>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2.5">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Plan Dual y Anclajes ({planSemanal?.dias?.length || 0} días)
          </h5>
          {planSemanal?.dias?.length ? (
            planSemanal.dias.map((d) => (
              <div key={d.id} className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-lime-300">{d.dia} • {d.bloqueHorario || 'Libre'}</span>
                  {d.esDiaComodin && <span className="text-[10px] text-cyan-300">🃏 Comodín</span>}
                </div>
                <p className="text-[11px] text-slate-300 truncate">{d.nombreSesion}</p>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500">Plan aún no generado.</p>
          )}
        </div>
      </div>

      {/* Ultimos check-ins */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Historial Reciente ({historialCheckins.length})
        </h5>
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {[...historialCheckins].reverse().slice(0, 5).map((c) => (
            <div key={c.id} className="flex items-center justify-between text-xs rounded-lg bg-slate-950/60 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span className="font-semibold text-slate-200">{c.fecha}</span>
                <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-lime-300">
                  {c.estado}
                </span>
                {c.barreraNombre && <span className="truncate text-slate-400">{c.barreraNombre}</span>}
              </div>
              <span className="text-slate-500 shrink-0">{c.tiempoRealMin}m</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

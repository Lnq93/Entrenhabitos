import { useEffect, useState } from 'react';
import { Lock, Unlock, Clock, Save, Shield, Edit3, Check } from 'lucide-react';
import { useWakeLock } from '../../hooks/useWakeLock.js';

export function PlanDualView({ summary, onUpdatePlan }) {
  const { planSemanal } = summary;
  const wakeLock = useWakeLock();
  const [editing, setEditing] = useState(false);
  const [frecuencia, setFrecuencia] = useState(planSemanal?.frecuenciaObjetivo || 3);
  const [diasDraft, setDiasDraft] = useState([]);
  const [viewModeByDay, setViewModeByDay] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (planSemanal) {
      setFrecuencia(planSemanal.frecuenciaObjetivo || planSemanal.dias?.length || 3);
      setDiasDraft(planSemanal.dias || []);
    }
  }, [planSemanal]);

  if (!planSemanal || !planSemanal.dias?.length) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-300">
        Todavía no tenés un Plan Dual asignado. Completá primero el Diagnóstico Inicial.
      </div>
    );
  }

  const getMode = (dayIdx, dayObj) => {
    if (viewModeByDay[dayIdx]) return viewModeByDay[dayIdx];
    return planSemanal.preferirMinima || dayObj.preferirMinima ? 'minima' : 'ideal';
  };

  const handleFieldChange = (idx, field, value) => {
    setDiasDraft((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d)));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg('');
    try {
      await onUpdatePlan({
        frecuenciaObjetivo: diasDraft.length || frecuencia,
        preferirMinima: Boolean(planSemanal.preferirMinima),
        dias: diasDraft
      });
      setEditing(false);
      setStatusMsg('Anclajes horarios y Plan Dual guardados en PostgreSQL.');
    } catch (err) {
      setStatusMsg(err.message || 'No se pudo actualizar el plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Barra superior del plan + WakeLock PWA */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-white">Plan Semanal Dual & Anclajes</h2>
          <p className="text-xs text-slate-400">
            Objetivo: <strong className="text-lime-300">{planSemanal.frecuenciaObjetivo} sesiones/semana</strong> • Cada día tiene su versión completa y su escudo rápido.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {wakeLock.supported && (
            <button
              type="button"
              onClick={wakeLock.toggle}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                wakeLock.active
                  ? 'border-lime-400 bg-lime-400/15 text-lime-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {wakeLock.active ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              {wakeLock.active ? 'Pantalla Activa (Gym)' : 'Mantener Pantalla'}
            </button>
          )}

          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20 transition"
            >
              <Edit3 className="h-3.5 w-3.5" /> Editar Horarios y Comodín
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-lime-300 transition"
            >
              <Save className="h-3.5 w-3.5" /> {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          )}
        </div>
      </div>

      {planSemanal.preferirMinima && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-center gap-2">
          <Shield className="h-4 w-4 shrink-0" />
          <span>
            <strong>Semana de Descarga activa:</strong> tu Coach dejó seleccionada por defecto la Versión Mínima para cuidar tu adherencia sin agotarte.
          </span>
        </div>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-lime-500/40 bg-lime-500/10 px-4 py-2.5 text-xs text-lime-200 flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" /> {statusMsg}
        </div>
      )}

      {/* Grid de dias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {diasDraft.map((day, idx) => {
          const mode = getMode(idx, day);
          const currentVariant = mode === 'minima' ? day.minima : day.ideal;
          return (
            <div
              key={day.id || idx}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-lime-400">
                        {day.dia}
                      </span>
                      {day.esDiaComodin && (
                        <span className="rounded-full bg-cyan-500/15 border border-cyan-500/35 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                          🃏 Comodín
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-white mt-0.5">{day.nombreSesion}</h3>
                  </div>

                  {/* Toggle Ideal vs Minima */}
                  <div className="flex rounded-xl bg-slate-800 p-1 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setViewModeByDay((p) => ({ ...p, [idx]: 'ideal' }))}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        mode === 'ideal' ? 'bg-lime-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      Ideal ({day.ideal.duracionMin}m)
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewModeByDay((p) => ({ ...p, [idx]: 'minima' }))}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        mode === 'minima' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      Mínima ({day.minima.duracionMin}m)
                    </button>
                  </div>
                </div>

                {/* Bloque de Anclaje Horario */}
                {!editing ? (
                  <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-3 py-2 text-xs flex items-center gap-2 text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <span>
                      <strong>{day.bloqueHorario || 'Horario abierto'}</strong>
                      {day.gatilloCotidiano ? ` — ${day.gatilloCotidiano}` : ''}
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-950 border border-cyan-500/30 p-3 space-y-2.5 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Bloque horario</label>
                        <input
                          type="text"
                          value={day.bloqueHorario || ''}
                          onChange={(e) => handleFieldChange(idx, 'bloqueHorario', e.target.value)}
                          placeholder="19:30 hs"
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100"
                        />
                      </div>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer text-slate-200">
                        <input
                          type="checkbox"
                          checked={Boolean(day.esDiaComodin)}
                          onChange={(e) => handleFieldChange(idx, 'esDiaComodin', e.target.checked)}
                          className="accent-cyan-400"
                        />
                        <span>Marcar Día Comodín</span>
                      </label>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Gatillo cotidiano (Intención de implementación)
                      </label>
                      <input
                        type="text"
                        value={day.gatilloCotidiano || ''}
                        onChange={(e) => handleFieldChange(idx, 'gatilloCotidiano', e.target.value)}
                        placeholder="Ej. Ni bien salgo de trabajar"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100"
                      />
                    </div>
                  </div>
                )}

                {/* Lista de Ejercicios */}
                <div
                  className={`rounded-xl border p-3.5 ${
                    mode === 'minima'
                      ? 'border-amber-500/35 bg-amber-500/5'
                      : 'border-lime-500/30 bg-lime-500/5'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-100 mb-2">{currentVariant.titulo}</p>
                  <ul className="space-y-1.5">
                    {(currentVariant.ejercicios || []).map((ex, i) => (
                      <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                        <span className={mode === 'minima' ? 'text-amber-400' : 'text-lime-400'}>▸</span>
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

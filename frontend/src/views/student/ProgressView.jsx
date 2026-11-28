import { useState } from 'react';
import { Calendar, BarChart3, CheckCircle2 } from 'lucide-react';

export function ProgressView({ summary, onScheduleInterview }) {
  const { metricas, historialCheckins = [], entrevistas = [] } = summary;
  const [fecha, setFecha] = useState(() => new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]);
  const [hora, setHora] = useState('19:00');
  const [notas, setNotas] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSchedule = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await onScheduleInterview({ fecha, hora, notas });
      setMsg('Turno 1-a-1 solicitado con tu resumen conductual adjunto.');
      setNotas('');
    } catch (err) {
      setMsg(err.message || 'No se pudo agendar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <span className="text-[11px] text-slate-400 font-semibold">Adherencia Total</span>
          <p className="text-2xl font-extrabold text-lime-400 mt-1">{metricas.tasaAdherencia}%</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <span className="text-[11px] text-slate-400 font-semibold">Salvataje Mínima (TSVM)</span>
          <p className="text-2xl font-extrabold text-amber-400 mt-1">{metricas.tasaSalvatajeMinima}%</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <span className="text-[11px] text-slate-400 font-semibold">Retorno Medio (MTTR)</span>
          <p className="text-2xl font-extrabold text-cyan-400 mt-1">{metricas.mttrDias}d</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <span className="text-[11px] text-slate-400 font-semibold">Descansos Protegidos</span>
          <p className="text-2xl font-extrabold text-emerald-400 mt-1">
            {metricas.descansosProtegidosCount || 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Historial y Barreras */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2 mb-3">
              <BarChart3 className="h-4 w-4 text-lime-400" /> Barreras Detectadas
            </h3>
            {metricas.barrerasFrecuentes?.length ? (
              <div className="space-y-2.5">
                {metricas.barrerasFrecuentes.map((b) => (
                  <div key={b.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200">{b.icon} {b.name}</span>
                      <span className="text-slate-400 font-bold">{b.count} ({b.percentage}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${b.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Sin fricciones registradas hasta ahora.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h3 className="text-sm font-extrabold text-white mb-3">Últimos Check-ins</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {[...historialCheckins].reverse().slice(0, 8).map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-200">{c.fecha}</span>
                    <span className="mx-2 text-slate-600">•</span>
                    <span className="uppercase font-bold text-lime-300">{c.estado}</span>
                    {c.barreraNombre && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{c.barreraIcono} {c.barreraNombre}</p>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">{c.tiempoRealMin} min</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Agendar Entrevista 1-a-1 */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Calendar className="h-4 w-4 text-cyan-400" /> Sesiones 1-a-1 con tu Coach
          </h3>
          <form onSubmit={handleSchedule} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-400 mb-1">Fecha</label>
                <input
                  type="date"
                  required
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Hora</label>
                <input
                  type="text"
                  required
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  placeholder="19:00"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">¿Qué querés ajustar en la reunión?</label>
              <textarea
                rows={2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Ej. Reorganizar horarios de la semana que viene..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-cyan-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 transition"
            >
              {busy ? 'Enviando...' : 'Solicitar Sesión 1-a-1'}
            </button>
          </form>

          {msg && (
            <div className="rounded-xl border border-lime-500/40 bg-lime-500/10 px-3 py-2 text-xs text-lime-200 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
            </div>
          )}

          {entrevistas.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              {entrevistas.map((e) => (
                <div key={e.id} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs">
                  <div className="flex justify-between font-bold text-slate-100">
                    <span>{e.fecha} • {e.hora} hs</span>
                    <span className="uppercase text-cyan-300">{e.estado}</span>
                  </div>
                  {e.acuerdoSesion && (
                    <p className="mt-1 text-lime-300">Acuerdo: {e.acuerdoSesion}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

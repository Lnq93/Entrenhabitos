import { useEffect, useState } from 'react';
import { ClipboardCheck, Handshake, CheckCircle2 } from 'lucide-react';

export function CoachScriptView({
  studentsList,
  selectedStudentId,
  selectedDossier,
  onSelectStudent,
  onApplyPrescription
}) {
  const [checkedMap, setCheckedMap] = useState({});
  const [agreement, setAgreement] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setCheckedMap({});
    setStatus('');
  }, [selectedStudentId]);

  const talkingPoints = selectedDossier?.talkingPoints || [];
  const checkedCount = Object.values(checkedMap).filter(Boolean).length;

  const handleSaveAgreement = async (e) => {
    e.preventDefault();
    if (!selectedDossier?.alumno?.id || !agreement.trim()) return;
    setBusy(true);
    setStatus('');
    try {
      await onApplyPrescription(selectedDossier.alumno.id, {
        tipo: 'ACUERDO_1A1',
        mensaje: agreement.trim(),
        payload: { puntosAbordadosCount: checkedCount }
      });
      setStatus('Acuerdo quincenal fijado y visible en la app del alumno.');
      setAgreement('');
    } catch (err) {
      setStatus(err.message || 'Error guardando acuerdo');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-cyan-400" /> Guion Dinámico de Entrevista 1-a-1
          </h2>
          <p className="text-xs text-slate-400">
            Puntos generados automáticamente desde las barreras y telemetría real del asesorado.
          </p>
        </div>

        <select
          value={selectedStudentId || ''}
          onChange={(e) => onSelectStudent(Number(e.target.value), false)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
        >
          {studentsList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre} ({s.alertaRiesgo.toUpperCase()})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          {talkingPoints.map((tp, idx) => {
            const checked = Boolean(checkedMap[idx]);
            return (
              <label
                key={idx}
                className={`block cursor-pointer rounded-2xl border p-4 transition ${
                  checked
                    ? 'border-lime-500/40 bg-lime-500/5 opacity-80'
                    : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setCheckedMap((p) => ({ ...p, [idx]: e.target.checked }))}
                    className="mt-1 h-4 w-4 accent-lime-400"
                  />
                  <div className="space-y-1 text-xs">
                    <span className="inline-block rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                      {tp.categoria}
                    </span>
                    <h3 className="text-sm font-bold text-white">{tp.tema}</h3>
                    <p className="text-slate-300 leading-relaxed">{tp.detalle}</p>
                    <p className="text-amber-300 font-medium pt-1">💬 {tp.sugerenciaCoach}</p>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <form
          onSubmit={handleSaveAgreement}
          className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3 h-fit"
        >
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-extrabold text-white flex items-center gap-2 text-sm">
              <Handshake className="h-4 w-4 text-lime-400" /> Acuerdo de Cierre 1-a-1
            </h3>
            <span className="text-slate-400">{checkedCount}/{talkingPoints.length} tildados</span>
          </div>

          <textarea
            rows={4}
            required
            value={agreement}
            onChange={(e) => setAgreement(e.target.value)}
            placeholder="Ej. Durante las próximas 2 semanas protegemos Martes 19:30 hs (Ideal o Escudo 18 min) y Sábado 10:30 hs como Día Comodín."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy || !selectedDossier}
            className="w-full rounded-xl bg-lime-400 py-3 text-xs font-extrabold text-slate-950 hover:bg-lime-300 transition disabled:opacity-50"
          >
            {busy ? 'Fijando...' : 'Fijar Acuerdo en la App del Alumno'}
          </button>

          {status && (
            <div className="rounded-xl border border-lime-500/40 bg-lime-500/10 px-3 py-2 text-xs text-lime-200 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {status}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

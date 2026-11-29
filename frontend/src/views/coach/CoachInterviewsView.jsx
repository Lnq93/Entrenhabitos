import { useState } from 'react';
import { Calendar, Check, RotateCcw, CheckCircle2, Download, ExternalLink } from 'lucide-react';
import { AvatarDisplay } from '../../components/AvatarDisplay.jsx';
import { RiskBadge } from '../../components/RiskBadge.jsx';
import { buildGoogleCalendarUrl, downloadInterviewIcs } from '../../utils/calendarExport.js';

export function CoachInterviewsView({ interviews = [], onUpdateInterview }) {
  const [acuerdosDraft, setAcuerdosDraft] = useState({});
  const [busyId, setBusyId] = useState(null);

  const handleAction = async (id, payload) => {
    setBusyId(id);
    try {
      await onUpdateInterview(id, payload);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Calendar className="h-4 w-4 text-cyan-400" /> Agenda de Entrevistas 1-a-1
          </h2>
          <p className="text-xs text-slate-400">
            Confirmá turnos solicitados, registrá acuerdos y cerrá o reabrí sesiones con consistencia clínica.
          </p>
        </div>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-slate-200">
          {interviews.length} sesiones
        </span>
      </div>

      {interviews.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-400">
          No hay entrevistas registradas todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {interviews.map((iv) => (
            <div
              key={iv.id}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <AvatarDisplay
                    avatarUrl={iv.alumnoAvatarUrl}
                    avatar={iv.alumnoAvatar}
                    nombre={iv.alumnoNombre}
                    size="md"
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-white">{iv.alumnoNombre}</h3>
                    <p className="text-xs text-cyan-300 font-semibold">
                      {iv.fecha} • {iv.hora} hs
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {iv.alumnoAlertaRiesgo && <RiskBadge risk={iv.alumnoAlertaRiesgo} compact />}
                  <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-200">
                    {iv.estado}
                  </span>
                </div>
              </div>

              {iv.notasAlumno && (
                <p className="text-xs text-slate-300 bg-slate-950/60 border border-slate-800 rounded-xl p-2.5">
                  <strong>Nota del alumno:</strong> {iv.notasAlumno}
                </p>
              )}

              {iv.acuerdoSesion && (
                <p className="text-xs text-lime-300 bg-lime-500/10 border border-lime-500/30 rounded-xl p-2.5 flex items-start gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span><strong>Acuerdo:</strong> {iv.acuerdoSesion}</span>
                </p>
              )}

              {iv.estado !== 'completada' && (
                <input
                  type="text"
                  value={acuerdosDraft[iv.id] ?? iv.acuerdoSesion ?? ''}
                  onChange={(e) => setAcuerdosDraft((p) => ({ ...p, [iv.id]: e.target.value }))}
                  placeholder="Acuerdo al completar (se fija arriba en la app del alumno)..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500"
                />
              )}

              <div className="flex flex-wrap gap-2">
                {iv.estado === 'pendiente' && (
                  <button
                    type="button"
                    disabled={busyId === iv.id}
                    onClick={() => handleAction(iv.id, { estado: 'confirmada' })}
                    className="inline-flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-400"
                  >
                    <Check className="h-3.5 w-3.5" /> Confirmar Turno
                  </button>
                )}

                {(iv.estado === 'pendiente' || iv.estado === 'confirmada') && (
                  <button
                    type="button"
                    disabled={busyId === iv.id}
                    onClick={() =>
                      handleAction(iv.id, {
                        estado: 'completada',
                        acuerdoSesion: (acuerdosDraft[iv.id] ?? iv.acuerdoSesion ?? '').trim() || 'Seguimiento 1-a-1 completado.',
                        puntosAbordadosCount: iv.talkingPointsSugeridos?.length || 3
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-lime-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-lime-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completar y Fijar Acuerdo
                  </button>
                )}

                {iv.estado === 'completada' && (
                  <button
                    type="button"
                    disabled={busyId === iv.id}
                    onClick={() => handleAction(iv.id, { estado: 'confirmada' })}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reabrir Sesión
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => downloadInterviewIcs(iv, { studentName: iv.alumnoNombre })}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400"
                >
                  <Download className="h-3.5 w-3.5 text-cyan-400" /> .ics
                </button>
                <a
                  href={buildGoogleCalendarUrl(iv, { studentName: iv.alumnoNombre })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-lime-400"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-lime-400" /> Google
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

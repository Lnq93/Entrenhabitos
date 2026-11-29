import { useEffect, useState } from 'react';
import { Search, Users, AlertTriangle, TrendingUp, CalendarClock } from 'lucide-react';
import { RiskBadge } from '../../components/RiskBadge.jsx';
import { AvatarDisplay } from '../../components/AvatarDisplay.jsx';
import { DossierSkeleton } from '../../components/Skeleton.jsx';
import { CoachDossierView } from './CoachDossierView.jsx';

export function CoachDashboardView({
  dashboard,
  studentsList,
  selectedStudentId,
  selectedDossier,
  dossierLoading = false,
  searchQuery,
  riskFilter,
  onSearchChange,
  onRiskFilterChange,
  onSelectStudent,
  onApplyPrescription
}) {
  const { kpis } = dashboard;
  const [localQ, setLocalQ] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localQ);
    }, 220);
    return () => clearTimeout(timer);
  }, [localQ, onSearchChange]);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* 4 KPI Cards de Cohorte */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Asesorados</span>
            <Users className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-extrabold text-white mt-1">{kpis.totalAlumnos}</p>
        </div>

        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
          <div className="flex items-center justify-between text-red-300 text-xs">
            <span>Alerta Roja</span>
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <p className="text-2xl font-extrabold text-red-400 mt-1">{kpis.enRiesgoRojo}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Adherencia Media</span>
            <TrendingUp className="h-4 w-4 text-lime-400" />
          </div>
          <p className="text-2xl font-extrabold text-lime-400 mt-1">{kpis.adherenciaPromedio}%</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Turnos Activos</span>
            <CalendarClock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-amber-300 mt-1">{kpis.entrevistasPendientes}</p>
        </div>
      </div>

      {/* Buscador Fail-Closed + Filtro Semaforo */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={localQ}
            onChange={(e) => setLocalQ(e.target.value)}
            placeholder="Buscar alumno por nombre, profesión o arquetipo..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-3.5 py-2 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto">
          {[
            { id: '', label: 'Todos' },
            { id: 'rojo', label: 'Rojo' },
            { id: 'amarillo', label: 'Amarillo' },
            { id: 'verde', label: 'Verde' }
          ].map((f) => (
            <button
              key={f.id || 'all'}
              type="button"
              onClick={() => onRiskFilterChange(f.id)}
              className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                riskFilter === f.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail en Escritorio / Lista en Movil */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {studentsList.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-xs text-slate-400">
              No se encontraron asesorados con ese criterio de búsqueda.
            </div>
          ) : (
            studentsList.map((st) => {
              const selected = Number(st.id) === Number(selectedStudentId);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectStudent(st.id, true)}
                  className={`group w-full rounded-2xl border p-4 text-left transition-all duration-200 ${
                    selected
                      ? 'border-cyan-400 bg-cyan-950/25 shadow-lg'
                      : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarDisplay
                        avatarUrl={st.avatarUrl}
                        avatar={st.avatar}
                        nombre={st.nombre}
                        size="md"
                        interactive
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-white truncate">{st.nombre}</p>
                        <p className="text-[11px] text-slate-400 truncate">{st.arquetipo}</p>
                      </div>
                    </div>
                    <RiskBadge risk={st.alertaRiesgo} compact />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Adherencia: <strong className="text-slate-100">{st.scoreAdherencia}%</strong>
                    </span>
                    <span>
                      Mínima: <strong className="text-amber-300">{st.tasaSalvatajeMinima}%</strong>
                    </span>
                    <span>
                      MTTR: <strong className="text-cyan-300">{st.mttrDias}d</strong>
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Panel derecho en Escritorio con la Ficha 360 en vivo */}
        <div className="hidden lg:block lg:col-span-7">
          {dossierLoading && Number(selectedDossier?.alumno?.id) !== Number(selectedStudentId) ? (
            <DossierSkeleton />
          ) : (
            <div key={selectedDossier?.alumno?.id || 'empty'} className="animate-fade-up">
              <CoachDossierView
                dossier={selectedDossier}
                onApplyPrescription={onApplyPrescription}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

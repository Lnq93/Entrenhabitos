import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  UserCheck,
  FileText,
  Calendar,
  ArrowRightLeft,
  LogOut,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import {
  createCoachPrescription,
  getCoachDashboard,
  getCoachInterviews,
  getStudentDossier,
  searchCoachStudents,
  updateCoachInterview
} from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDirectionalTab } from '../../hooks/useDirectionalTab.js';
import { AvatarDisplay } from '../../components/AvatarDisplay.jsx';
import { DashboardSkeleton, DossierSkeleton } from '../../components/Skeleton.jsx';
import { CoachDashboardView } from './CoachDashboardView.jsx';
import { CoachDossierView } from './CoachDossierView.jsx';
import { CoachScriptView } from './CoachScriptView.jsx';
import { CoachInterviewsView } from './CoachInterviewsView.jsx';

const TABS = [
  { id: 'semaforo', label: 'Semáforo', icon: Activity },
  { id: 'dossier', label: 'Ficha 360°', icon: UserCheck },
  { id: 'guion', label: 'Guion 1-a-1', icon: FileText },
  { id: 'turnos', label: 'Turnos', icon: Calendar }
];

export function CoachShell({ onOpenDemoSwitcher, onOpenTrustCenter, onOpenProfile }) {
  const { user, logout } = useAuth();
  const { tab, selectTab, tabMotionClass } = useDirectionalTab(TABS, 'semaforo');
  const [dashboard, setDashboard] = useState(null);
  const [studentsList, setStudentsList] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [interviews, setInterviews] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [dashRes, intvRes] = await Promise.all([getCoachDashboard(), getCoachInterviews()]);
      setDashboard(dashRes);
      setInterviews(intvRes.interviews || []);
      if (!searchQuery && !riskFilter) {
        setStudentsList(dashRes.alumnos || []);
      }
      setSelectedStudentId((prev) => prev || dashRes.alumnos?.[0]?.id || null);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el Panel del Coach');
    } finally {
      setLoading(false);
    }
  }, [riskFilter, searchQuery]);

  useEffect(() => {
    setLoading(true);
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    let active = true;
    const runSearch = async () => {
      if (!searchQuery && !riskFilter) {
        if (dashboard?.alumnos) setStudentsList(dashboard.alumnos);
        return;
      }
      try {
        const res = await searchCoachStudents({ q: searchQuery, risk: riskFilter });
        if (active) setStudentsList(res.alumnos || []);
      } catch {
        // Ignorar fallos transitorios de tipeo
      }
    };
    runSearch();
    return () => {
      active = false;
    };
  }, [searchQuery, riskFilter, dashboard]);

  useEffect(() => {
    let active = true;
    const loadDossier = async () => {
      if (!selectedStudentId) return;
      setDossierLoading(true);
      try {
        const data = await getStudentDossier(selectedStudentId);
        if (active) setSelectedDossier(data);
      } catch {
        if (active) setSelectedDossier(null);
      } finally {
        if (active) setDossierLoading(false);
      }
    };
    loadDossier();
    return () => {
      active = false;
    };
  }, [selectedStudentId]);

  const handleSelectStudent = (studentId, switchOnMobile = false) => {
    setSelectedStudentId(studentId);
    if (switchOnMobile && typeof window !== 'undefined' && window.innerWidth < 1024) {
      selectTab('dossier');
    }
  };

  const handleApplyPrescription = async (studentId, payload) => {
    const res = await createCoachPrescription(studentId, payload);
    setSelectedDossier(res.dossier);
    await loadAll();
    return res;
  };

  const handleUpdateInterview = async (interviewId, payload) => {
    await updateCoachInterview(interviewId, payload);
    await loadAll();
    if (selectedStudentId) {
      const updated = await getStudentDossier(selectedStudentId);
      setSelectedDossier(updated);
    }
  };

  const redAlerts = dashboard?.kpis?.enRiesgoRojo || 0;

  return (
    <div className="min-h-dvh flex flex-col md:flex-row">
      {/* Sidebar Desktop Coach */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800 bg-slate-950/90 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 font-black">
              🧠
            </span>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-white">ENTRENHÁBITOS</div>
              <div className="text-[11px] text-cyan-300 font-semibold">Panel Coach 1-a-1</div>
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
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-cyan-400/15 text-cyan-200 border border-cyan-400/30 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    <span>{t.label}</span>
                  </span>
                  {t.id === 'semaforo' && redAlerts > 0 && (
                    <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      {redAlerts}
                    </span>
                  )}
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
              <p className="truncate text-[11px] text-cyan-300">Mi perfil y ajustes</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('privacidad')}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-400/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" /> Centro Legal, B2B y ARCO
          </button>
          <button
            type="button"
            onClick={onOpenDemoSwitcher}
            className="w-full flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-cyan-400" /> Probar Vista Alumno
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

      <div className="flex-1 md:pl-64 pb-16 md:pb-8 flex flex-col">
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
                  Coach · {user?.nombre}
                </h1>
                <p className="text-[11px] text-cyan-300">
                  {redAlerts > 0 ? `${redAlerts} alumno(s) en riesgo crítico` : 'Cohorte estable'}
                </p>
              </div>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenTrustCenter?.('privacidad')}
                className="md:hidden rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-2 text-cyan-300 hover:text-cyan-200"
                title="Centro Legal y ARCO"
              >
                <ShieldCheck className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={loadAll}
                className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
                title="Actualizar"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenDemoSwitcher}
                className="md:hidden inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-bold text-cyan-200"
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

          {/* Tabs Movil del Coach debajo del header (libre de badges inferiores) */}
          <nav className="md:hidden grid grid-cols-4 border-t border-slate-800/80 bg-slate-950/90">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTab(t.id)}
                  className={`relative flex flex-col items-center justify-center py-2 text-[10px] font-bold border-b-2 transition-all duration-200 ${
                    active
                      ? 'text-cyan-300 border-cyan-400 bg-cyan-400/5'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 mb-0.5" />
                  <span className="truncate max-w-full px-1">{t.label}</span>
                  {t.id === 'semaforo' && redAlerts > 0 && (
                    <span className="absolute top-1.5 right-5 h-2 w-2 rounded-full bg-red-500" />
                  )}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
          {loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200">
              {error}
            </div>
          ) : dashboard ? (
            <div key={tab} className={tabMotionClass}>
              {tab === 'semaforo' && (
                <CoachDashboardView
                  dashboard={dashboard}
                  studentsList={studentsList}
                  selectedStudentId={selectedStudentId}
                  selectedDossier={selectedDossier}
                  dossierLoading={dossierLoading}
                  searchQuery={searchQuery}
                  riskFilter={riskFilter}
                  onSearchChange={setSearchQuery}
                  onRiskFilterChange={setRiskFilter}
                  onSelectStudent={handleSelectStudent}
                  onApplyPrescription={handleApplyPrescription}
                />
              )}
              {tab === 'dossier' &&
                (dossierLoading && Number(selectedDossier?.alumno?.id) !== Number(selectedStudentId) ? (
                  <DossierSkeleton />
                ) : (
                  <div key={selectedDossier?.alumno?.id || 'empty'} className="animate-fade-up">
                    <CoachDossierView
                      dossier={selectedDossier}
                      onApplyPrescription={handleApplyPrescription}
                    />
                  </div>
                ))}
              {tab === 'guion' && (
                <CoachScriptView
                  studentsList={dashboard.alumnos || []}
                  selectedStudentId={selectedStudentId}
                  selectedDossier={selectedDossier}
                  onSelectStudent={handleSelectStudent}
                  onApplyPrescription={handleApplyPrescription}
                />
              )}
              {tab === 'turnos' && (
                <CoachInterviewsView
                  interviews={interviews}
                  onUpdateInterview={handleUpdateInterview}
                />
              )}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}

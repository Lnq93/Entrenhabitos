import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LoginView } from './components/LoginView.jsx';
import { DemoSwitcherModal } from './components/DemoSwitcherModal.jsx';
import { TrustCenterModal } from './components/TrustCenterModal.jsx';
import { UpdatePromptBanner } from './components/UpdatePromptBanner.jsx';
import { useAppUpdate } from './hooks/useAppUpdate.js';
import { StudentShell } from './views/student/StudentShell.jsx';
import { CoachShell } from './views/coach/CoachShell.jsx';
import { AdminShell } from './views/admin/AdminShell.jsx';

const PUBLIC_TRUST_ROUTES = {
  '/privacidad': 'privacidad',
  '/terminos': 'terminos',
  '/faq': 'faq',
  '/arco': 'arco',
  '/arrepentimiento': 'arrepentimiento'
};

function resolveInitialTrustState() {
  if (typeof window === 'undefined') return { open: false, tab: 'privacidad' };
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace('#', '').toLowerCase();
  const matched = PUBLIC_TRUST_ROUTES[path] || PUBLIC_TRUST_ROUTES[`/${hash}`];
  return matched ? { open: true, tab: matched } : { open: false, tab: 'privacidad' };
}

function MainRouter() {
  const { user, loading } = useAuth();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [trustCenter, setTrustCenter] = useState(() => resolveInitialTrustState());
  const [adminViewMode, setAdminViewMode] = useState('admin');
  const appUpdate = useAppUpdate();

  const openTrustCenter = (tab = 'privacidad') => {
    setTrustCenter({ open: true, tab });
  };

  if (loading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 text-slate-300">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-400 text-2xl text-slate-950 font-black animate-pulse">
          ⚡
        </span>
        <p className="text-sm font-semibold">Conectando con Entrenhábitos...</p>
      </div>
    );
  }

  return (
    <>
      <UpdatePromptBanner
        open={appUpdate.updateAvailable}
        availableVersion={appUpdate.availableVersion}
        availableBuildId={appUpdate.availableBuildId}
        applying={appUpdate.applying}
        onInstallNow={appUpdate.applyUpdate}
        onLater={appUpdate.deferUpdate}
      />

      {!user ? (
        <LoginView onOpenTrustCenter={openTrustCenter} />
      ) : user.rol === 'ADMIN' && adminViewMode === 'admin' ? (
        <AdminShell
          onSwitchToCoach={() => setAdminViewMode('coach')}
          onOpenTrustCenter={openTrustCenter}
          appVersion={appUpdate.currentVersion}
          appBuildId={appUpdate.currentBuildId}
          onCheckUpdates={appUpdate.checkNow}
        />
      ) : user.rol === 'COACH' || user.rol === 'ADMIN' ? (
        <div className="flex flex-col min-h-dvh">
          {user.rol === 'ADMIN' && (
            <div className="bg-violet-950/90 border-b border-violet-500/40 px-4 py-2 flex items-center justify-between gap-2 text-xs text-violet-100">
              <span>Modo supervisión: estás viendo el Panel Coach como Administrador.</span>
              <button
                type="button"
                onClick={() => setAdminViewMode('admin')}
                className="rounded-lg bg-violet-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-400"
              >
                Volver a Torre ADMIN
              </button>
            </div>
          )}
          <CoachShell
            onOpenDemoSwitcher={() => setSwitcherOpen(true)}
            onOpenTrustCenter={openTrustCenter}
          />
        </div>
      ) : (
        <StudentShell
          onOpenDemoSwitcher={() => setSwitcherOpen(true)}
          onOpenTrustCenter={openTrustCenter}
        />
      )}

      <DemoSwitcherModal open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
      <TrustCenterModal
        open={trustCenter.open}
        activeTab={trustCenter.tab}
        onSelectTab={(tab) => setTrustCenter({ open: true, tab })}
        onClose={() => setTrustCenter((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainRouter />
    </AuthProvider>
  );
}

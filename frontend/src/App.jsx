import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LoginView } from './components/LoginView.jsx';
import { DemoSwitcherModal } from './components/DemoSwitcherModal.jsx';
import { TrustCenterModal } from './components/TrustCenterModal.jsx';
import { UpdatePromptBanner } from './components/UpdatePromptBanner.jsx';
import { ProfileModal } from './components/ProfileModal.jsx';
import { WelcomeGreetingBanner } from './components/WelcomeGreetingBanner.jsx';
import { AppBootScreen } from './components/Skeleton.jsx';
import { useAppUpdate } from './hooks/useAppUpdate.js';
import { useTheme } from './hooks/useTheme.js';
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

function isUnknownAppRoute() {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/index.html') return false;
  return !PUBLIC_TRUST_ROUTES[path];
}

function NotFoundView({ onGoHome }) {
  return (
    <div className="min-h-dvh flex items-center justify-center p-5 animate-screen-enter">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/95 p-6 text-center space-y-4 shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/40 text-lg font-black text-amber-300">
          404
        </div>
        <h1 className="text-lg font-extrabold text-white">No encontramos esta página</h1>
        <p className="text-xs text-slate-400 leading-relaxed">
          El enlace puede haber cambiado o estar mal escrito. Volvé al inicio para seguir con tu plan.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="w-full rounded-xl bg-lime-400 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-lime-300"
        >
          Volver al inicio
        </button>
      </div>
    </div>
  );
}

function resolveInitialTrustState() {
  if (typeof window === 'undefined') return { open: false, tab: 'privacidad' };
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace('#', '').toLowerCase();
  const matched = PUBLIC_TRUST_ROUTES[path] || PUBLIC_TRUST_ROUTES[`/${hash}`];
  return matched ? { open: true, tab: matched } : { open: false, tab: 'privacidad' };
}

function MainRouter() {
  const { user, loading, welcomeEvent, dismissWelcome } = useAuth();
  const { theme, setTheme } = useTheme(user?.temaUi || null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [trustCenter, setTrustCenter] = useState(() => resolveInitialTrustState());
  const [notFoundRoute, setNotFoundRoute] = useState(() => isUnknownAppRoute());
  const [adminViewMode, setAdminViewMode] = useState('admin');
  const appUpdate = useAppUpdate();

  const openTrustCenter = (tab = 'privacidad') => {
    setTrustCenter({ open: true, tab });
  };

  if (loading) {
    return <AppBootScreen />;
  }

  if (notFoundRoute) {
    return (
      <NotFoundView
        onGoHome={() => {
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', '/');
          }
          setNotFoundRoute(false);
        }}
      />
    );
  }

  const screenKey = !user
    ? 'login'
    : user.rol === 'ADMIN' && adminViewMode === 'admin'
      ? `admin-${user.id}`
      : user.rol === 'COACH' || user.rol === 'ADMIN'
        ? `coach-${user.id}`
        : `student-${user.id}`;

  return (
    <>
      <WelcomeGreetingBanner welcomeEvent={welcomeEvent} onDismiss={dismissWelcome} />

      <UpdatePromptBanner
        open={appUpdate.updateAvailable}
        availableVersion={appUpdate.availableVersion}
        availableNotes={appUpdate.availableNotes}
        applying={appUpdate.applying}
        onInstallNow={appUpdate.applyUpdate}
        onLater={appUpdate.deferUpdate}
      />

      <div key={screenKey} className="animate-screen-enter">
        {!user ? (
          <LoginView
            onOpenTrustCenter={openTrustCenter}
            theme={theme}
            onChangeTheme={setTheme}
          />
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
                <span>Supervisión: Vista Coach.</span>
                <button
                  type="button"
                  onClick={() => setAdminViewMode('admin')}
                  className="rounded-lg bg-violet-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-400"
                >
                  Volver a ADMIN
                </button>
              </div>
            )}
            <CoachShell
              onOpenDemoSwitcher={() => setSwitcherOpen(true)}
              onOpenTrustCenter={openTrustCenter}
              onOpenProfile={() => setProfileOpen(true)}
            />
          </div>
        ) : (
          <StudentShell
            onOpenDemoSwitcher={() => setSwitcherOpen(true)}
            onOpenTrustCenter={openTrustCenter}
            onOpenProfile={() => setProfileOpen(true)}
          />
        )}
      </div>

      <DemoSwitcherModal open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        appVersion={appUpdate.currentVersion}
        onCheckUpdates={appUpdate.checkNow}
      />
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

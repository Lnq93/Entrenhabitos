import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LoginView } from './components/LoginView.jsx';
import { DemoSwitcherModal } from './components/DemoSwitcherModal.jsx';
import { TrustCenterModal } from './components/TrustCenterModal.jsx';
import { StudentShell } from './views/student/StudentShell.jsx';
import { CoachShell } from './views/coach/CoachShell.jsx';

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
      {!user ? (
        <LoginView onOpenTrustCenter={openTrustCenter} />
      ) : user.rol === 'COACH' || user.rol === 'ADMIN' ? (
        <CoachShell
          onOpenDemoSwitcher={() => setSwitcherOpen(true)}
          onOpenTrustCenter={openTrustCenter}
        />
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

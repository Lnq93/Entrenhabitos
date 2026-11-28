import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LoginView } from './components/LoginView.jsx';
import { DemoSwitcherModal } from './components/DemoSwitcherModal.jsx';
import { StudentShell } from './views/student/StudentShell.jsx';
import { CoachShell } from './views/coach/CoachShell.jsx';

function MainRouter() {
  const { user, loading } = useAuth();
  const [switcherOpen, setSwitcherOpen] = useState(false);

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

  if (!user) {
    return <LoginView />;
  }

  return (
    <>
      {user.rol === 'COACH' || user.rol === 'ADMIN' ? (
        <CoachShell onOpenDemoSwitcher={() => setSwitcherOpen(true)} />
      ) : (
        <StudentShell onOpenDemoSwitcher={() => setSwitcherOpen(true)} />
      )}

      <DemoSwitcherModal open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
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

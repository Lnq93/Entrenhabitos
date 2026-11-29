import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AvatarDisplay } from './AvatarDisplay.jsx';

export function WelcomeGreetingBanner({ welcomeEvent, onDismiss }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!welcomeEvent) return undefined;
    setExiting(false);
    const fadeTimer = setTimeout(() => setExiting(true), 3600);
    const killTimer = setTimeout(() => onDismiss?.(), 3900);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(killTimer);
    };
  }, [welcomeEvent, onDismiss]);

  if (!welcomeEvent?.user) return null;

  const { mode, user } = welcomeEvent;
  const firstName = (user.nombre || 'Hola').split(' ')[0];
  const headline =
    mode === 'register'
      ? `¡Bienvenido/a a Entrenhábitos, ${firstName}!`
      : user.rol === 'COACH'
        ? `¡Hola Coach ${firstName}! Cohorte lista`
        : user.rol === 'ADMIN'
          ? `Acceso Administrador activo`
          : `¡Qué bueno verte, ${firstName}!`;

  const subtitle =
    mode === 'register'
      ? 'Arrancamos sin culpa: respondé 5 preguntas cortas y armamos tu plan.'
      : user.rol === 'COACH'
        ? 'Tu semáforo y tus seguimientos 1-a-1 están actualizados.'
        : 'Hoy suma cada paso, aunque sea la versión rápida.';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3">
      <div
        role="status"
        className={`pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-lime-400/50 bg-slate-900/95 px-4 py-3 shadow-2xl backdrop-blur-md ${
          exiting ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <AvatarDisplay
            avatarUrl={user.avatarUrl}
            avatar={user.avatar}
            nombre={user.nombre}
            size="md"
            showFlexSalute
            greetKey={welcomeEvent.id}
          />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-lime-300 truncate">{headline}</p>
            <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Cerrar saludo"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

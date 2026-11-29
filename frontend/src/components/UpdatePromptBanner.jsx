import { Sparkles, RefreshCw, Clock } from 'lucide-react';

export function UpdatePromptBanner({
  open,
  availableVersion,
  availableBuildId,
  applying,
  onInstallNow,
  onLater
}) {
  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 inset-x-3 z-50 max-w-lg mx-auto rounded-2xl border border-lime-400/50 bg-slate-900/95 backdrop-blur-md p-3.5 shadow-2xl animate-fade-up"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/15 border border-lime-400/35 text-lime-300">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-extrabold text-white">
              Nueva actualización disponible {availableVersion ? `(v${availableVersion})` : ''}
            </p>
            {availableBuildId && availableBuildId !== 'sw-waiting' && (
              <span className="hidden sm:inline rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
                {availableBuildId}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
            Hay mejoras listas para Entrenhábitos. Podés instalarla ahora (conserva tu sesión) o dejarla para luego.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={applying}
              onClick={onInstallNow}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-lime-300 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${applying ? 'animate-spin' : ''}`} />
              {applying ? 'Actualizando...' : 'Instalar ahora'}
            </button>
            <button
              type="button"
              disabled={applying}
              onClick={onLater}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-60"
            >
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Luego
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

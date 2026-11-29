export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3 ${className}`}>
      <div className="h-4 w-1/3 rounded-lg bg-slate-800 skeleton-shimmer" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-lg bg-slate-800/80 skeleton-shimmer ${
            idx === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-4 animate-fade-up" aria-busy="true" aria-label="Cargando contenido">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <SkeletonCard lines={4} className="lg:col-span-7" />
        <SkeletonCard lines={3} className="lg:col-span-5" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
      </div>
    </div>
  );
}

export function DossierSkeleton() {
  return (
    <div className="space-y-4 animate-fade-up" aria-busy="true" aria-label="Cargando ficha del alumno">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 rounded-full bg-slate-800 skeleton-shimmer shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-40 rounded-lg bg-slate-800 skeleton-shimmer" />
            <div className="h-3 w-28 rounded-lg bg-slate-800/80 skeleton-shimmer" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="h-14 rounded-xl bg-slate-800/70 skeleton-shimmer" />
          <div className="h-14 rounded-xl bg-slate-800/70 skeleton-shimmer" />
          <div className="h-14 rounded-xl bg-slate-800/70 skeleton-shimmer" />
        </div>
      </div>
      <SkeletonCard lines={3} />
    </div>
  );
}

export function AppBootScreen() {
  return (
    <div
      className="min-h-dvh flex flex-col items-center justify-center gap-4 px-6 animate-screen-enter"
      aria-busy="true"
      aria-label="Iniciando Entrenhábitos"
    >
      <div className="relative">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-400 text-2xl font-black shadow-lg animate-pop">
          ⚡
        </span>
      </div>
      <div className="text-center space-y-1">
        <p className="text-base font-extrabold text-white tracking-tight">Entrenhábitos</p>
        <p className="text-xs text-slate-400">Preparando tu espacio de entrenamiento...</p>
      </div>
      <div className="w-44 h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-lime-400 skeleton-shimmer" />
      </div>
    </div>
  );
}

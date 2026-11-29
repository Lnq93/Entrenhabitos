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

const RISK_STYLES = {
  verde: {
    label: 'Óptimo',
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
  },
  amarillo: {
    label: 'Atención',
    dot: 'bg-amber-400',
    pill: 'bg-amber-500/15 text-amber-300 border-amber-500/35'
  },
  rojo: {
    label: 'Riesgo Crítico',
    dot: 'bg-red-400 animate-pulse',
    pill: 'bg-red-500/15 text-red-300 border-red-500/35'
  }
};

export function RiskBadge({ risk = 'verde', compact = false }) {
  const style = RISK_STYLES[risk] || RISK_STYLES.verde;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.pill}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      {compact ? risk.toUpperCase() : style.label}
    </span>
  );
}

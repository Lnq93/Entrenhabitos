export function AdherenceRing({
  adherencePct = 0,
  idealCount = 0,
  minimaCount = 0,
  missedCount = 0,
  size = 112
}) {
  const pct = Math.max(0, Math.min(100, Number(adherencePct) || 0));
  const total = idealCount + minimaCount + missedCount;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const idealShare = total > 0 ? idealCount / total : 0;
  const minimaShare = total > 0 ? minimaCount / total : 0;

  const idealLen = circumference * idealShare;
  const minimaLen = circumference * minimaShare;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="var(--ring-track, #1e293b)"
          strokeWidth={strokeWidth}
        />
        {minimaLen > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--accent-warm, #f59e0b)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${minimaLen} ${circumference}`}
            strokeDashoffset={-idealLen}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        )}
        {idealLen > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--accent-primary, #84cc16)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${idealLen} ${circumference}`}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-extrabold tracking-tight text-slate-50">{pct}%</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Adherencia
        </span>
      </div>
    </div>
  );
}

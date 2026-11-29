import { useEffect, useMemo, useState } from 'react';
import { findPresetAvatar, getPresetAvatarDataUri } from '../data/avatars.js';

const SIZES = {
  sm: 'h-8 w-8 text-base',
  md: 'h-10 w-10 text-xl',
  lg: 'h-14 w-14 text-2xl',
  xl: 'h-20 w-20 text-3xl'
};

/**
 * Icono SVG animado exclusivo de saludo fitness con flexion de biceps.
 */
function FitnessFlexArmIcon({ sizeClass = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={sizeClass}
      fill="none"
      aria-hidden="true"
    >
      {/* Chispas de energia */}
      <path
        d="M24 5l1.1 2.2L27.5 8l-2.4.8L24 11l-1.1-2.2L20.5 8l2.4-.8L24 5z"
        fill="#facc15"
        className="avatar-flex-spark"
      />
      {/* Hombro y biceps flexionado */}
      <g className="avatar-flex-bicep">
        <path
          d="M6.5 23.5c0-4 3.2-6.8 7.5-6.8 2.6 0 4.8 1.2 5.9 3.3l-1.8 4.9c-2 1.2-5 1.8-8.1 1.6-2-.1-3.5-1.3-3.5-3z"
          fill="#fbbf24"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>
      {/* Antebrazo y puno haciendo saludo de fuerza */}
      <g className="avatar-flex-forearm">
        <path
          d="M17.4 20.5l3.8-7.4c.7-1.4 2.4-1.9 3.7-1.1 1.3.8 1.7 2.5.9 3.8l-3.9 7.8c-.7 1.3-2.5 1.7-3.7.8-1.1-.8-1.5-2.5-.8-3.9z"
          fill="#f59e0b"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="23.3" cy="11.8" r="2.9" fill="#fde68a" stroke="#0f172a" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function PresetAvatarSvg({ preset, className = 'h-full w-full' }) {
  const item = typeof preset === 'string' ? findPresetAvatar(preset) : preset;
  const dataUri = useMemo(() => (item ? getPresetAvatarDataUri(item) : null), [item]);
  if (!item || !dataUri) return null;

  return (
    <img
      src={dataUri}
      alt={item.label || 'Avatar'}
      className={`object-cover ${className}`}
      loading="lazy"
      decoding="async"
    />
  );
}

export function AvatarDisplay({
  avatarUrl = null,
  avatar = '👤',
  nombre = 'Usuario',
  size = 'md',
  interactive = false,
  greetKey = 0,
  showFlexSalute = false,
  className = ''
}) {
  const sizeClass = SIZES[size] || SIZES.md;
  const preset = useMemo(() => findPresetAvatar(avatarUrl), [avatarUrl]);
  const presetUri = useMemo(() => (preset ? getPresetAvatarDataUri(preset) : null), [preset]);
  const isImageData =
    typeof avatarUrl === 'string' && /^data:image\/(webp|jpeg|png);base64,/i.test(avatarUrl);

  const [saluting, setSaluting] = useState(Boolean(showFlexSalute));

  useEffect(() => {
    if (!interactive && !showFlexSalute && greetKey === 0) return undefined;
    setSaluting(true);
    const t = setTimeout(() => setSaluting(false), 950);
    return () => clearTimeout(t);
  }, [avatarUrl, greetKey, interactive, showFlexSalute]);

  const badgePosClass =
    size === 'xl'
      ? '-right-1 -bottom-1 h-7 w-7'
      : size === 'lg'
        ? '-right-1 -bottom-1 h-6 w-6'
        : '-right-1 -bottom-0.5 h-5 w-5';

  const armSvgSize = size === 'xl' ? 'h-5 w-5' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <span
      className={`group relative inline-flex shrink-0 items-center justify-center ${
        saluting ? 'avatar-greeting-active' : ''
      } ${className}`}
      onMouseEnter={() => {
        if (interactive || showFlexSalute) setSaluting(true);
      }}
    >
      <span
        className={`inline-flex items-center justify-center overflow-hidden rounded-full border-2 border-slate-700/80 bg-slate-800 shadow-sm transition-transform duration-200 group-hover:scale-105 ${sizeClass}`}
      >
        {isImageData ? (
          <img src={avatarUrl} alt={nombre} className="h-full w-full object-cover" />
        ) : presetUri ? (
          <img src={presetUri} alt={nombre} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true">{avatar || '👤'}</span>
        )}
      </span>

      {(showFlexSalute || interactive) && (
        <span
          title="¡Saludo fitness de fuerza!"
          className={`pointer-events-none absolute flex items-center justify-center rounded-full border border-slate-900 bg-lime-400 shadow-md transition-transform duration-200 group-hover:scale-110 ${badgePosClass}`}
        >
          <FitnessFlexArmIcon sizeClass={armSvgSize} />
        </span>
      )}
    </span>
  );
}

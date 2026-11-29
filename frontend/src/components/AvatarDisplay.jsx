import { findPresetAvatar } from '../data/avatars.js';

const SIZES = {
  sm: 'h-8 w-8 text-base',
  md: 'h-10 w-10 text-xl',
  lg: 'h-12 w-12 text-2xl',
  xl: 'h-16 w-16 text-3xl'
};

function MascotGraphic({ mascot }) {
  if (mascot === 'fox') {
    return (
      <>
        <polygon points="18,16 32,34 14,42" fill="#f97316" />
        <polygon points="62,16 48,34 66,42" fill="#f97316" />
        <circle cx="40" cy="44" r="20" fill="#fb923c" />
        <polygon points="24,48 40,64 56,48 40,54" fill="#fff7ed" />
        <circle cx="33" cy="41" r="2.6" fill="#0f172a" />
        <circle cx="47" cy="41" r="2.6" fill="#0f172a" />
        <circle cx="40" cy="49" r="3" fill="#0f172a" />
      </>
    );
  }
  if (mascot === 'bear') {
    return (
      <>
        <circle cx="24" cy="24" r="8" fill="#a16207" />
        <circle cx="56" cy="24" r="8" fill="#a16207" />
        <circle cx="40" cy="44" r="21" fill="#ca8a04" />
        <ellipse cx="40" cy="50" rx="9" ry="7" fill="#fef3c7" />
        <circle cx="32" cy="40" r="2.6" fill="#0f172a" />
        <circle cx="48" cy="40" r="2.6" fill="#0f172a" />
        <circle cx="40" cy="47" r="3" fill="#0f172a" />
      </>
    );
  }
  if (mascot === 'cat') {
    return (
      <>
        <polygon points="18,14 34,30 16,38" fill="#c084fc" />
        <polygon points="62,14 46,30 64,38" fill="#c084fc" />
        <circle cx="40" cy="45" r="19" fill="#d8b4fe" />
        <path d="M30 42 Q33 39 36 42" stroke="#0f172a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M44 42 Q47 39 50 42" stroke="#0f172a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <polygon points="38,48 42,48 40,51" fill="#ec4899" />
      </>
    );
  }
  if (mascot === 'owl') {
    return (
      <>
        <circle cx="40" cy="44" r="21" fill="#10b981" />
        <circle cx="32" cy="40" r="8" fill="#ecfdf5" />
        <circle cx="48" cy="40" r="8" fill="#ecfdf5" />
        <circle cx="32" cy="40" r="3.5" fill="#0f172a" />
        <circle cx="48" cy="40" r="3.5" fill="#0f172a" />
        <polygon points="36,47 44,47 40,54" fill="#f59e0b" />
      </>
    );
  }
  if (mascot === 'peak') {
    return (
      <>
        <polygon points="14,62 36,24 58,62" fill="#22d3ee" />
        <polygon points="34,62 50,34 68,62" fill="#0ea5e9" />
        <polygon points="36,24 29,36 43,36" fill="#f8fafc" />
      </>
    );
  }
  if (mascot === 'lotus') {
    return (
      <>
        <ellipse cx="40" cy="42" rx="10" ry="20" fill="#34d399" />
        <ellipse cx="26" cy="46" rx="9" ry="15" transform="rotate(-28 26 46)" fill="#6ee7b7" />
        <ellipse cx="54" cy="46" rx="9" ry="15" transform="rotate(28 54 46)" fill="#6ee7b7" />
      </>
    );
  }
  if (mascot === 'star') {
    return (
      <polygon
        points="40,14 47,31 65,32 51,44 55,62 40,52 25,62 29,44 15,32 33,31"
        fill="#fbbf24"
      />
    );
  }
  return (
    <polygon points="44,14 23,44 39,44 35,66 57,36 41,36" fill="#a3e635" />
  );
}

function HumanPortraitGraphic({ item }) {
  return (
    <>
      {item.style === 'afro' && <circle cx="40" cy="31" r="19" fill={item.hair} />}
      {item.style === 'long' && <rect x="23" y="21" width="34" height="32" rx="14" fill={item.hair} />}
      {item.style === 'hijab' && <circle cx="40" cy="37" r="22" fill={item.hair} />}
      {item.style === 'braids' && (
        <>
          <rect x="20" y="28" width="8" height="28" rx="4" fill={item.hair} />
          <rect x="52" y="28" width="8" height="28" rx="4" fill={item.hair} />
        </>
      )}
      {item.style === 'bun' && <circle cx="40" cy="17" r="8" fill={item.hair} />}

      {/* Hombros / torso */}
      <path d="M16 74 C16 56 64 56 64 74 Z" fill={item.shirt} />

      {/* Cabeza */}
      <circle cx="40" cy="36" r="14" fill={item.skin} />

      {/* Peinados frontales */}
      {item.style !== 'bald' && item.style !== 'hijab' && (
        <path
          d="M26 34 C26 20 54 20 54 34 C49 28 31 28 26 34 Z"
          fill={item.hair}
        />
      )}
      {item.style === 'curly' && (
        <>
          <circle cx="31" cy="23" r="5" fill={item.hair} />
          <circle cx="40" cy="21" r="5.5" fill={item.hair} />
          <circle cx="49" cy="23" r="5" fill={item.hair} />
        </>
      )}
      {item.style === 'bandana' && (
        <rect x="25" y="25" width="30" height="5" rx="2.5" fill="#84cc16" />
      )}

      {/* Ojos y sonrisa */}
      <circle cx="34.5" cy="36" r="1.9" fill="#0f172a" />
      <circle cx="45.5" cy="36" r="1.9" fill="#0f172a" />
      <path d="M35 42 Q40 46 45 42" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />

      {item.glasses && (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none">
          <circle cx="34.5" cy="36" r="4.3" />
          <circle cx="45.5" cy="36" r="4.3" />
          <line x1="38.8" y1="36" x2="41.2" y2="36" />
        </g>
      )}

      {/* Rueda deportiva visible en avatar inclusivo */}
      {item.style === 'wheelchair' && (
        <g stroke="#f8fafc" strokeWidth="2.5" fill="none">
          <circle cx="24" cy="63" r="8" />
          <circle cx="56" cy="63" r="8" />
        </g>
      )}
    </>
  );
}

export function PresetAvatarSvg({ preset, className = 'h-full w-full' }) {
  const item = typeof preset === 'string' ? findPresetAvatar(preset) : preset;
  if (!item) return null;

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <rect width="80" height="80" rx="24" fill={item.bg} />
      {item.mascot ? <MascotGraphic mascot={item.mascot} /> : <HumanPortraitGraphic item={item} />}
    </svg>
  );
}

export function AvatarDisplay({
  avatarUrl = null,
  avatar = '👤',
  nombre = 'Usuario',
  size = 'md',
  className = ''
}) {
  const sizeClass = SIZES[size] || SIZES.md;
  const preset = findPresetAvatar(avatarUrl);
  const isImageData =
    typeof avatarUrl === 'string' && /^data:image\/(webp|jpeg|png);base64,/i.test(avatarUrl);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-700/80 bg-slate-800 ${sizeClass} ${className}`}
    >
      {isImageData ? (
        <img src={avatarUrl} alt={nombre} className="h-full w-full object-cover" />
      ) : preset ? (
        <PresetAvatarSvg preset={preset} />
      ) : (
        <span aria-hidden="true">{avatar || '👤'}</span>
      )}
    </span>
  );
}

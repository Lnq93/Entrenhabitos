// Galeria curada de 20 avatares inclusivos y divertidos (JSX puro SVG, 0 dependencias)
export const INCLUSIVE_AVATARS = [
  // 12 retratos humanos diversos (tonos de piel, cabello, lentes, hiyab, edad, silla de ruedas)
  { id: 'luna', label: 'Luna', bg: '#1e3a8a', skin: '#f6d5b8', hair: '#27272a', shirt: '#84cc16', style: 'long' },
  { id: 'mateo', label: 'Mateo', bg: '#064e3b', skin: '#d99b6c', hair: '#18181b', shirt: '#38bdf8', style: 'short' },
  { id: 'amara', label: 'Amara', bg: '#4c1d95', skin: '#7c4a2d', hair: '#111827', shirt: '#f59e0b', style: 'afro' },
  { id: 'sofia', label: 'Sofía', bg: '#701a75', skin: '#f2c4a2', hair: '#9a3412', shirt: '#a3e635', style: 'bun', glasses: true },
  { id: 'nour', label: 'Nour', bg: '#134e4a', skin: '#e5b38d', hair: '#0ea5e9', shirt: '#22d3ee', style: 'hijab' },
  { id: 'leo', label: 'Leo', bg: '#7c2d12', skin: '#fde2cf', hair: '#b45309', shirt: '#fbbf24', style: 'curly' },
  { id: 'elena', label: 'Elena', bg: '#312e81', skin: '#c68652', hair: '#e2e8f0', shirt: '#34d399', style: 'senior', glasses: true },
  { id: 'dante', label: 'Dante', bg: '#1f2937', skin: '#8d5524', hair: '#1c1917', shirt: '#a3e635', style: 'bald', glasses: true },
  { id: 'valen', label: 'Valen', bg: '#831843', skin: '#f0c0a0', hair: '#312e81', shirt: '#f472b6', style: 'braids' },
  { id: 'kenji', label: 'Kenji', bg: '#0f172a', skin: '#f5cfa8', hair: '#171717', shirt: '#2dd4bf', style: 'side' },
  { id: 'rosa', label: 'Rosa', bg: '#3f6212', skin: '#b57b52', hair: '#3f2e21', shirt: '#bef264', style: 'wheelchair' },
  { id: 'ariel', label: 'Ariel', bg: '#1e293b', skin: '#ecc29f', hair: '#57534e', shirt: '#fb923c', style: 'bandana' },

  // 8 avatares divertidos / simbolicos de energia y movimiento
  { id: 'fox', label: 'Zorro Runner', bg: '#7c2d12', mascot: 'fox' },
  { id: 'bear', label: 'Oso Fuerte', bg: '#1e3a8a', mascot: 'bear' },
  { id: 'cat', label: 'Gato Zen', bg: '#3b0764', mascot: 'cat' },
  { id: 'owl', label: 'Búho Enfoque', bg: '#064e3b', mascot: 'owl' },
  { id: 'spark', label: 'Rayo Activo', bg: '#1a2e05', mascot: 'spark' },
  { id: 'peak', label: 'Cumbre', bg: '#083344', mascot: 'peak' },
  { id: 'lotus', label: 'Calma', bg: '#022c22', mascot: 'lotus' },
  { id: 'star', label: 'Impulso', bg: '#451a03', mascot: 'star' }
];

export function findPresetAvatar(presetValue) {
  if (!presetValue || typeof presetValue !== 'string' || !presetValue.startsWith('preset:')) {
    return null;
  }
  const slug = presetValue.slice(7);
  return INCLUSIVE_AVATARS.find((a) => a.id === slug) || null;
}

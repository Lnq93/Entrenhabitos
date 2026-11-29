export const UI_THEMES = [
  {
    id: 'dark',
    name: 'Noche Atlética',
    tagline: 'Oscuro clásico de gimnasio con acento lima.',
    category: 'Base',
    isLight: false,
    metaColor: '#090d16',
    swatches: ['#090d16', '#0f172a', '#84cc16', '#22d3ee']
  },
  {
    id: 'light',
    name: 'Día Minimal',
    tagline: 'Fondo claro luminoso, limpio y de alta lectura.',
    category: 'Base',
    isLight: true,
    metaColor: '#f4f7f5',
    swatches: ['#f4f7f5', '#ffffff', '#65a30d', '#0e7490']
  },
  {
    id: 'cobalt',
    name: '@entrenhabitos Cobalto & Oro',
    tagline: 'Identidad oficial editorial: azul cobalto y dorado.',
    category: 'Tendencia Marca',
    isLight: false,
    metaColor: '#071126',
    swatches: ['#071126', '#0e1c3a', '#facc15', '#3b82f6']
  },
  {
    id: 'botanical',
    name: 'Salvia & Terracota',
    tagline: 'Calma mineral cálida anti-fatiga visual.',
    category: 'Tendencia Bienestar',
    isLight: true,
    metaColor: '#f4efe6',
    swatches: ['#f4efe6', '#fffcf7', '#3b6e52', '#c46247']
  },
  {
    id: 'obsidian',
    name: 'Grafito & Coral Eléctrico',
    tagline: 'Estudio nocturno mate con coral y menta viva.',
    category: 'Tendencia Studio',
    isLight: false,
    metaColor: '#121010',
    swatches: ['#121010', '#1c1917', '#fb7185', '#2dd4bf']
  }
];

export const VALID_THEME_IDS = new Set(UI_THEMES.map((t) => t.id));

export function normalizeThemeId(theme) {
  return VALID_THEME_IDS.has(theme) ? theme : 'dark';
}

export function getThemeMeta(theme) {
  const id = normalizeThemeId(theme);
  return UI_THEMES.find((t) => t.id === id) || UI_THEMES[0];
}

import { createAvatar } from '@dicebear/core';
import * as avataaars from '@dicebear/avataaars';
import * as adventurer from '@dicebear/adventurer';
import * as lorelei from '@dicebear/lorelei';
import * as micah from '@dicebear/micah';
import * as bottts from '@dicebear/bottts';

export const DICEBEAR_STYLES = {
  av: { id: 'av', label: 'Ilustrado', module: avataaars },
  mi: { id: 'mi', label: 'Editorial', module: micah },
  ad: { id: 'ad', label: 'Aventura', module: adventurer },
  lo: { id: 'lo', label: 'Moderno', module: lorelei },
  bo: { id: 'bo', label: 'FitBot', module: bottts }
};

export const INCLUSIVE_AVATARS = [
  // 14 retratos humanos elaborados, inclusivos y diversos (DiceBear multi-estilo)
  {
    id: 'luna',
    label: 'Luna · Hoodie Deportivo',
    styleKey: 'av',
    badge: '💪',
    options: {
      seed: 'entrenhabitos-luna-26',
      backgroundColor: ['1d4ed8'],
      skinColor: ['ffdbb4'],
      top: ['longButNotTooLong'],
      hairColor: ['2c1b18'],
      clothing: ['hoodie'],
      clothesColor: ['84cc16'],
      eyes: ['happy'],
      mouth: ['smile']
    }
  },
  {
    id: 'mateo',
    label: 'Mateo · Coach / Pro',
    styleKey: 'av',
    badge: '🏅',
    options: {
      seed: 'entrenhabitos-mateo-pro',
      backgroundColor: ['0f766e'],
      skinColor: ['d08b5b'],
      top: ['theCaesarAndSidePart'],
      hairColor: ['2c1b18'],
      facialHair: ['beardLight'],
      facialHairProbability: 100,
      clothing: ['collarAndSweater'],
      clothesColor: ['2563eb'],
      eyes: ['default'],
      mouth: ['smile']
    }
  },
  {
    id: 'amara',
    label: 'Amara · Afro Power',
    styleKey: 'av',
    badge: '🔥',
    options: {
      seed: 'entrenhabitos-amara-power',
      backgroundColor: ['5b21b6'],
      skinColor: ['614335'],
      top: ['froBand'],
      hairColor: ['2c1b18'],
      hatColor: ['facc15'],
      clothing: ['hoodie'],
      clothesColor: ['f59e0b'],
      eyes: ['happy'],
      mouth: ['twinkle']
    }
  },
  {
    id: 'sofia',
    label: 'Sofía · Creativa',
    styleKey: 'lo',
    badge: '✨',
    options: {
      seed: 'entrenhabitos-sofia-lorelei',
      backgroundColor: ['701a75'],
      glasses: ['variant02'],
      glassesProbability: 100,
      mouth: ['happy04'],
      eyes: ['variant18']
    }
  },
  {
    id: 'nour',
    label: 'Nour · Hiyab Activo',
    styleKey: 'av',
    badge: '🌟',
    options: {
      seed: 'entrenhabitos-nour-hijab',
      backgroundColor: ['115e59'],
      skinColor: ['edb98a'],
      top: ['hijab'],
      hatColor: ['06b6d4'],
      clothing: ['hoodie'],
      clothesColor: ['1e293b'],
      eyes: ['happy'],
      mouth: ['smile']
    }
  },
  {
    id: 'leo',
    label: 'Leo · Curly Fit',
    styleKey: 'av',
    badge: '⚡',
    options: {
      seed: 'entrenhabitos-leo-curly',
      backgroundColor: ['9a3412'],
      skinColor: ['ffdbb4'],
      top: ['curly'],
      hairColor: ['b58143'],
      clothing: ['graphicShirt'],
      clothesColor: ['2563eb'],
      eyes: ['wink'],
      mouth: ['smile']
    }
  },
  {
    id: 'elena',
    label: 'Elena · Vitalidad Senior',
    styleKey: 'av',
    badge: '🌿',
    options: {
      seed: 'entrenhabitos-elena-senior',
      backgroundColor: ['312e81'],
      skinColor: ['d08b5b'],
      top: ['bun'],
      hairColor: ['e8e1e1'],
      accessories: ['round'],
      accessoriesProbability: 100,
      clothing: ['collarAndSweater'],
      clothesColor: ['10b981'],
      eyes: ['happy'],
      mouth: ['smile']
    }
  },
  {
    id: 'dante',
    label: 'Dante · Enfoque Pro',
    styleKey: 'mi',
    badge: '🎯',
    options: {
      seed: 'entrenhabitos-dante-micah',
      backgroundColor: ['1e293b'],
      baseColor: ['ac6651'],
      hair: ['mrClean'],
      facialHair: ['beard'],
      facialHairProbability: 100,
      glasses: ['square'],
      glassesProbability: 100,
      shirt: ['crew'],
      shirtColor: ['84cc16'],
      eyes: ['smiling'],
      mouth: ['smile']
    }
  },
  {
    id: 'valen',
    label: 'Valen · Editorial Style',
    styleKey: 'lo',
    badge: '💫',
    options: {
      seed: 'entrenhabitos-valen-edit',
      backgroundColor: ['831843'],
      mouth: ['happy06'],
      eyes: ['variant20']
    }
  },
  {
    id: 'kenji',
    label: 'Kenji · Minimal Urbano',
    styleKey: 'mi',
    badge: '🥋',
    options: {
      seed: 'entrenhabitos-kenji-mi',
      backgroundColor: ['0f172a'],
      baseColor: ['f9c9b6'],
      hair: ['dannyPhantom'],
      glassesProbability: 0,
      shirt: ['collared'],
      shirtColor: ['22d3ee'],
      eyes: ['eyes'],
      mouth: ['laughing']
    }
  },
  {
    id: 'rosa',
    label: 'Rosa · Paratleta',
    styleKey: 'av',
    badge: '♿',
    options: {
      seed: 'entrenhabitos-rosa-para',
      backgroundColor: ['3f6212'],
      skinColor: ['ae5d29'],
      top: ['dreads01'],
      hairColor: ['2c1b18'],
      clothing: ['hoodie'],
      clothesColor: ['bef264'],
      eyes: ['happy'],
      mouth: ['twinkle']
    }
  },
  {
    id: 'ariel',
    label: 'Ariel · Turbante Sport',
    styleKey: 'av',
    badge: '🏃',
    options: {
      seed: 'entrenhabitos-ariel-turban',
      backgroundColor: ['7c2d12'],
      skinColor: ['edb98a'],
      top: ['turban'],
      hatColor: ['fbbf24'],
      facialHair: ['beardMedium'],
      facialHairProbability: 100,
      clothing: ['shirtCrewNeck'],
      clothesColor: ['0ea5e9'],
      eyes: ['default'],
      mouth: ['smile']
    }
  },
  {
    id: 'fox',
    label: 'Zorro Runner · Aventura',
    styleKey: 'ad',
    badge: '🦊',
    options: {
      seed: 'entrenhabitos-runner-adv',
      backgroundColor: ['9a3412'],
      skinColor: ['ecad80'],
      mouth: ['variant27']
    }
  },
  {
    id: 'bear',
    label: 'Oso Fuerte · Fuerza',
    styleKey: 'ad',
    badge: '🐻',
    options: {
      seed: 'entrenhabitos-strong-adv',
      backgroundColor: ['1e3a8a'],
      skinColor: ['9e5622'],
      glasses: ['variant03'],
      glassesProbability: 100,
      mouth: ['variant29']
    }
  },
  {
    id: 'cat',
    label: 'Gato Zen · Calma',
    styleKey: 'mi',
    badge: '🧘',
    options: {
      seed: 'entrenhabitos-zen-micah',
      backgroundColor: ['4c1d95'],
      baseColor: ['f9c9b6'],
      hair: ['turban'],
      shirt: ['open'],
      shirtColor: ['a78bfa'],
      eyes: ['smiling'],
      mouth: ['smile']
    }
  },
  {
    id: 'owl',
    label: 'Búho Foco · FitBot',
    styleKey: 'bo',
    badge: '🦉',
    options: {
      seed: 'entrenhabitos-owl-bot',
      backgroundColor: ['065f46'],
      baseColor: ['00acc1'],
      eyes: ['happy'],
      mouth: ['smile02']
    }
  },
  {
    id: 'spark',
    label: 'Rayo Activo · FitBot',
    styleKey: 'bo',
    badge: '⚡',
    options: {
      seed: 'entrenhabitos-spark-bot',
      backgroundColor: ['365314'],
      baseColor: ['7cb342'],
      eyes: ['glow'],
      mouth: ['smile01']
    }
  },
  {
    id: 'peak',
    label: 'Cumbre · FitBot Pro',
    styleKey: 'bo',
    badge: '🏔️',
    options: {
      seed: 'entrenhabitos-peak-bot',
      backgroundColor: ['164e63'],
      baseColor: ['039be5'],
      eyes: ['eva'],
      mouth: ['smile02']
    }
  },
  {
    id: 'lotus',
    label: 'Loto · Constancia',
    styleKey: 'lo',
    badge: '🪷',
    options: {
      seed: 'entrenhabitos-lotus-lorelei',
      backgroundColor: ['064e3b'],
      mouth: ['happy07'],
      eyes: ['variant15']
    }
  },
  {
    id: 'star',
    label: 'Impulso · Dorado',
    styleKey: 'bo',
    badge: '⭐',
    options: {
      seed: 'entrenhabitos-star-bot',
      backgroundColor: ['451a03'],
      baseColor: ['ffb300'],
      eyes: ['hearts'],
      mouth: ['smile01']
    }
  }
];

const DATA_URI_CACHE = new Map();

function buildDiceBearDataUri(styleKey, options) {
  const styleEntry = DICEBEAR_STYLES[styleKey] || DICEBEAR_STYLES.av;
  const cacheKey = `${styleEntry.id}:${JSON.stringify(options)}`;
  if (DATA_URI_CACHE.has(cacheKey)) {
    return DATA_URI_CACHE.get(cacheKey);
  }
  const avatar = createAvatar(styleEntry.module, {
    radius: 28,
    scale: 94,
    ...options
  });
  const uri = avatar.toDataUri();
  DATA_URI_CACHE.set(cacheKey, uri);
  return uri;
}

export function createCustomDiceBearPreset(styleKey = 'av', seed = '') {
  const safeStyle = DICEBEAR_STYLES[styleKey] ? styleKey : 'av';
  const cleanSeed = String(seed || Math.random().toString(36).slice(2, 10))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 18) || 'fit1';
  return `preset:db_${safeStyle}_${cleanSeed}`;
}

export function findPresetAvatar(presetValue) {
  if (!presetValue || typeof presetValue !== 'string' || !presetValue.startsWith('preset:')) {
    return null;
  }
  const slug = presetValue.slice(7);
  const curated = INCLUSIVE_AVATARS.find((a) => a.id === slug);
  if (curated) return curated;

  // Soporte dinamico seguro para presets DiceBear generados (preset:db_<style>_<seed>)
  const dynMatch = /^db_(av|mi|ad|lo|bo)_([a-z0-9_-]{2,24})$/.exec(slug);
  if (dynMatch) {
    const [, styleKey, seed] = dynMatch;
    const styleLabel = DICEBEAR_STYLES[styleKey]?.label || 'DiceBear';
    return {
      id: slug,
      label: `${styleLabel} #${seed.slice(0, 6)}`,
      styleKey,
      badge: '💪',
      options: {
        seed: `eh-${seed}`,
        backgroundColor: ['1e3a8a', '0f766e', '4c1d95', '9a3412', '3f6212']
      }
    };
  }
  return null;
}

export function getPresetAvatarDataUri(presetOrSlug) {
  const item =
    typeof presetOrSlug === 'string'
      ? findPresetAvatar(presetOrSlug.startsWith('preset:') ? presetOrSlug : `preset:${presetOrSlug}`)
      : presetOrSlug;
  if (!item) return null;
  return buildDiceBearDataUri(item.styleKey, item.options);
}

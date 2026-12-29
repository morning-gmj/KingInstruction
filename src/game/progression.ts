import { EnemySpriteId, EQUIP_META, ITEM_META } from './types';

const STORAGE_KEY = 'king_orders_progression_v1';

export interface ProgressionData {
  maxUnlockedLevel: number;
  totalClears: number;
  totalRescues: number;
  totalEnemiesDefeated: number;
  bestClearTimeSec: number | null;
  seenEnemyIds: EnemySpriteId[];
  collectedItemKeys: string[];
}

export const ALL_ENEMY_CATALOG: Array<{
  spriteId: EnemySpriteId;
  name: string;
  tierLabel: string;
}> = [
  { spriteId: 'goblin', name: 'ゴブリン精鋭兵', tierLabel: 'Tier 1' },
  { spriteId: 'kobold', name: 'コボルド斥候兵', tierLabel: 'Tier 1' },
  { spriteId: 'slime', name: 'ヴェノムスライム', tierLabel: 'Tier 1' },
  { spriteId: 'skeleton', name: 'スケルトンナイト', tierLabel: 'Tier 1-2' },
  { spriteId: 'orc', name: 'オークバーサーカー', tierLabel: 'Tier 1-2' },
  { spriteId: 'ghost', name: 'ファントム亡霊', tierLabel: 'Tier 1-2' },
  { spriteId: 'spider', name: 'ヴェノムアラクネ', tierLabel: 'Tier 1-2' },
  { spriteId: 'armor', name: '呪いの重装鎧', tierLabel: 'Tier 2' },
  { spriteId: 'wolf', name: 'ヘルハウンド', tierLabel: 'Tier 2' },
  { spriteId: 'gargoyle', name: 'オブシディアン・ガーゴイル', tierLabel: 'Tier 2' },
  { spriteId: 'mummy', name: '呪いのマミーロード', tierLabel: 'Tier 2' },
  { spriteId: 'golem', name: '黒鉄ゴーレム', tierLabel: 'Tier 2-3' },
  { spriteId: 'medusa', name: '深緑のメデューサ', tierLabel: 'Tier 2-3' },
  { spriteId: 'succubus', name: '魅惑のサキュバス', tierLabel: 'Tier 2-3' },
  { spriteId: 'wyvern', name: '暴風ワイバーン', tierLabel: 'Tier 2-3' },
  { spriteId: 'mimic', name: '貪欲ミミック', tierLabel: 'Trap Boss' },
  { spriteId: 'dark_knight', name: '黒騎士ガーディアン', tierLabel: 'Tier 3-4' },
  { spriteId: 'mage_lord', name: '魔王軍・魔導将', tierLabel: 'Tier 3-4' },
  { spriteId: 'minotaur', name: '深淵ミノタウロス', tierLabel: 'Tier 3' },
  { spriteId: 'vampire', name: 'ブラッドヴァンパイア伯爵', tierLabel: 'Tier 3' },
  { spriteId: 'lich', name: '深淵のリッチ王', tierLabel: 'Tier 3' },
  { spriteId: 'cerberus', name: '三頭犬ケルベロス', tierLabel: 'Tier 3' },
  { spriteId: 'reaper', name: '死神グリムリーパー', tierLabel: 'Tier 3-4' },
  { spriteId: 'kraken', name: '深淵のクラーケン', tierLabel: 'Tier 3' },
  { spriteId: 'chimera', name: '狂獣キメラ', tierLabel: 'Tier 3' },
  { spriteId: 'dragon', name: '魔王親衛ドラゴン', tierLabel: 'Tier 4' },
  { spriteId: 'behemoth', name: '魔王親衛ベヒーモス', tierLabel: 'Tier 4' },
  { spriteId: 'phoenix', name: '漆黒ダークフェニックス', tierLabel: 'Tier 4' },
  { spriteId: 'hydra', name: '深淵のヒドラ', tierLabel: 'Tier 4' },
  { spriteId: 'fallen_angel', name: '漆黒の堕天使セラフ', tierLabel: 'Tier 4' },
  { spriteId: 'titan', name: '古神タイタン・コロッサス', tierLabel: 'Tier 4' },
  { spriteId: 'demon_lord', name: '魔王ヴァルゴス', tierLabel: 'FINAL BOSS' },
];

export const ALL_ITEM_CATALOG: Array<{
  spriteKey: string;
  name: string;
  desc: string;
  isEquip: boolean;
}> = [
  ...Object.values(ITEM_META).map((m) => ({
    spriteKey: m.spriteKey,
    name: m.name,
    desc: m.desc,
    isEquip: false,
  })),
  ...Object.values(EQUIP_META).map((m) => ({
    spriteKey: m.spriteKey,
    name: m.name,
    desc: m.statText,
    isEquip: true,
  })),
];

export function getDefaultProgression(): ProgressionData {
  return {
    maxUnlockedLevel: 1,
    totalClears: 0,
    totalRescues: 0,
    totalEnemiesDefeated: 0,
    bestClearTimeSec: null,
    seenEnemyIds: [],
    collectedItemKeys: [],
  };
}

export function loadProgression(): ProgressionData {
  if (typeof window === 'undefined') return getDefaultProgression();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<ProgressionData>;
    return {
      maxUnlockedLevel: Math.max(1, parsed.maxUnlockedLevel ?? 1),
      totalClears: parsed.totalClears ?? 0,
      totalRescues: parsed.totalRescues ?? 0,
      totalEnemiesDefeated: parsed.totalEnemiesDefeated ?? 0,
      bestClearTimeSec: parsed.bestClearTimeSec ?? null,
      seenEnemyIds: Array.isArray(parsed.seenEnemyIds) ? parsed.seenEnemyIds : [],
      collectedItemKeys: Array.isArray(parsed.collectedItemKeys) ? parsed.collectedItemKeys : [],
    };
  } catch {
    return getDefaultProgression();
  }
}

export function saveProgression(data: ProgressionData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage quota error */
  }
}

/** 図鑑コンプリート数に応じた王家の永続ボーナス（やりこみ特典） */
export function getRoyalArchiveBonus(prog: ProgressionData): {
  hpBonus: number;
  atkBonus: number;
  defBonus: number;
} {
  const totalDiscovered = prog.seenEnemyIds.length + prog.collectedItemKeys.length;
  return {
    hpBonus: totalDiscovered * 2,
    atkBonus: Math.floor(totalDiscovered / 3),
    defBonus: Math.floor(totalDiscovered / 6),
  };
}

export function recordMatchIntoProgression(
  prev: ProgressionData,
  params: {
    victory: boolean;
    dungeonLevel: number;
    clearTimeSec: number;
    rescueCount: number;
    enemiesDefeated: number;
    seenEnemies: EnemySpriteId[];
    foundItems: string[];
  }
): { next: ProgressionData; newUnlockedLevel: boolean; newCatalogCount: number } {
  const enemySet = new Set<EnemySpriteId>(prev.seenEnemyIds);
  const itemSet = new Set<string>(prev.collectedItemKeys);
  const beforeCount = enemySet.size + itemSet.size;

  params.seenEnemies.forEach((id) => enemySet.add(id));
  params.foundItems.forEach((k) => itemSet.add(k));
  if (params.victory) enemySet.add('demon_lord');

  const afterCount = enemySet.size + itemSet.size;
  const nextUnlocked = params.victory
    ? Math.max(prev.maxUnlockedLevel, params.dungeonLevel + 1)
    : prev.maxUnlockedLevel;

  const bestTime = params.victory
    ? prev.bestClearTimeSec === null
      ? params.clearTimeSec
      : Math.min(prev.bestClearTimeSec, params.clearTimeSec)
    : prev.bestClearTimeSec;

  const next: ProgressionData = {
    maxUnlockedLevel: nextUnlocked,
    totalClears: prev.totalClears + (params.victory ? 1 : 0),
    totalRescues: prev.totalRescues + params.rescueCount,
    totalEnemiesDefeated: prev.totalEnemiesDefeated + params.enemiesDefeated,
    bestClearTimeSec: bestTime,
    seenEnemyIds: Array.from(enemySet),
    collectedItemKeys: Array.from(itemSet),
  };

  saveProgression(next);
  return {
    next,
    newUnlockedLevel: nextUnlocked > prev.maxUnlockedLevel,
    newCatalogCount: Math.max(0, afterCount - beforeCount),
  };
}

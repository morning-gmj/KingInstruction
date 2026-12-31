import { EnemySpriteId, EQUIP_META, ITEM_META, MapPattern, MAX_DUNGEON_LEVEL } from './types';

const STORAGE_KEY = 'king_orders_progression_v1';

export interface ProgressionData {
  maxUnlockedLevel: number;
  hasClearedAllLevels: boolean;
  /** 難易度（ノーマル / ハード）別の解放レベル（各1〜10） */
  maxUnlockedLevelByMode: Record<MapPattern, number>;
  /** 難易度別のLv.10完全制覇フラグ */
  hasClearedAllByMode: Record<MapPattern, boolean>;
  totalClears: number;
  totalRescues: number;
  totalEnemiesDefeated: number;
  bestClearTimeSec: number | null;
  gachaTickets: number;
  seenEnemyIds: EnemySpriteId[];
  collectedItemKeys: string[];
}

export const ALL_ENEMY_CATALOG: Array<{
  spriteId: EnemySpriteId;
  name: string;
  tierLabel: string;
}> = [
  { spriteId: 'bat', name: 'ダンジョンバット', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'rat', name: '地下大ネズミ', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'mushroom', name: '胞子マッシュルーム', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'imp', name: 'いたずらインプ', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'goblin_mage', name: 'ゴブリン見習い術師', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'slime_king_jr', name: '王冠ぷちスライム', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'frost_slime', name: '氷晶スライム', tierLabel: 'Tier 0 (雑魚)' },
  { spriteId: 'goblin', name: 'ゴブリン精鋭兵', tierLabel: 'Tier 1' },
  { spriteId: 'kobold', name: 'コボルド斥候兵', tierLabel: 'Tier 1' },
  { spriteId: 'slime', name: 'ヴェノムスライム', tierLabel: 'Tier 1' },
  { spriteId: 'skeleton', name: 'スケルトンナイト', tierLabel: 'Tier 1-2' },
  { spriteId: 'orc', name: 'オークバーサーカー', tierLabel: 'Tier 1-2' },
  { spriteId: 'ghost', name: 'ファントム亡霊', tierLabel: 'Tier 1-2' },
  { spriteId: 'spider', name: 'ヴェノムアラクネ', tierLabel: 'Tier 1-2' },
  { spriteId: 'harpy', name: '烈風ハーピー', tierLabel: 'Tier 1' },
  { spriteId: 'lizardman', name: 'リザードマン重槍兵', tierLabel: 'Tier 1' },
  { spriteId: 'bone_archer', name: 'スケルトンアーチャー', tierLabel: 'Tier 1' },
  { spriteId: 'sand_scorpion', name: 'デススコーピオン', tierLabel: 'Tier 1' },
  { spriteId: 'armor', name: '呪いの重装鎧', tierLabel: 'Tier 2' },
  { spriteId: 'wolf', name: 'ヘルハウンド', tierLabel: 'Tier 2' },
  { spriteId: 'gargoyle', name: 'オブシディアン・ガーゴイル', tierLabel: 'Tier 2' },
  { spriteId: 'mummy', name: '呪いのマミーロード', tierLabel: 'Tier 2' },
  { spriteId: 'golem', name: '黒鉄ゴーレム', tierLabel: 'Tier 2-3' },
  { spriteId: 'medusa', name: '深緑のメデューサ', tierLabel: 'Tier 2-3' },
  { spriteId: 'succubus', name: '魅惑のサキュバス', tierLabel: 'Tier 2-3' },
  { spriteId: 'wyvern', name: '暴風ワイバーン', tierLabel: 'Tier 2-3' },
  { spriteId: 'basilisk', name: '石化バジリスク', tierLabel: 'Tier 2' },
  { spriteId: 'treant', name: '呪木のトレント', tierLabel: 'Tier 2' },
  { spriteId: 'magma_salamander', name: 'マグマサラマンダー', tierLabel: 'Tier 2' },
  { spriteId: 'clockwork_knight', name: 'クロックワークナイト', tierLabel: 'Tier 2' },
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
  { spriteId: 'dullahan', name: '首なし騎士デュラハン', tierLabel: 'Tier 3' },
  { spriteId: 'banshee', name: '嘆きのバンシー', tierLabel: 'Tier 3' },
  { spriteId: 'ifrit', name: '紅蓮のイフリート', tierLabel: 'Tier 3' },
  { spriteId: 'crystal_golem', name: 'クリスタルゴーレム', tierLabel: 'Tier 3' },
  { spriteId: 'storm_griffin', name: 'ストームグリフォン', tierLabel: 'Tier 3' },
  { spriteId: 'dragon', name: '魔王親衛ドラゴン', tierLabel: 'Tier 4' },
  { spriteId: 'behemoth', name: '魔王親衛ベヒーモス', tierLabel: 'Tier 4' },
  { spriteId: 'phoenix', name: '漆黒ダークフェニックス', tierLabel: 'Tier 4' },
  { spriteId: 'hydra', name: '深淵のヒドラ', tierLabel: 'Tier 4' },
  { spriteId: 'fallen_angel', name: '漆黒の堕天使セラフ', tierLabel: 'Tier 4' },
  { spriteId: 'titan', name: '古神タイタン・コロッサス', tierLabel: 'Tier 4' },
  { spriteId: 'leviathan', name: '深海竜リヴァイアサン', tierLabel: 'Tier 4' },
  { spriteId: 'valkyrie_dark', name: '堕落戦乙女ヴァルキリー', tierLabel: 'Tier 4' },
  { spriteId: 'necro_dragon', name: 'ネクロボーン・ドラゴン', tierLabel: 'Tier 4' },
  { spriteId: 'metal_slime', name: '白銀レアゼリー', tierLabel: '✨ RARE LOOT' },
  { spriteId: 'golden_mimic', name: '黄金の王家ミミック', tierLabel: '✨ RARE LOOT' },
  { spriteId: 'crystal_fairy', name: '秘宝のクリスタル妖精', tierLabel: '✨ RARE LOOT' },
  { spriteId: 'rainbow_carbuncle', name: '虹色のカーバンクル', tierLabel: '✨ RARE LOOT' },
  { spriteId: 'starlight_mimic', name: '星屑の秘宝ミミック', tierLabel: '✨ RARE LOOT' },
  { spriteId: 'abyss_wyrm', name: '終焉の深淵竜アビスワーム', tierLabel: '☠️ 災厄級' },
  { spriteId: 'death_emperor', name: '冥界皇帝ハデス', tierLabel: '☠️ 災厄級' },
  { spriteId: 'chaos_golem', name: '破滅の魔神機カイザー', tierLabel: '☠️ 災厄級' },
  { spriteId: 'void_monarch', name: '虚無の覇神ヴォイドロード', tierLabel: '☠️ 災厄級' },
  { spriteId: 'star_eater', name: '星喰らいの災厄獣', tierLabel: '☠️ 災厄級' },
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
    hasClearedAllLevels: false,
    maxUnlockedLevelByMode: { NORMAL: 1, HARD: 1 },
    hasClearedAllByMode: { NORMAL: false, HARD: false },
    totalClears: 0,
    totalRescues: 0,
    totalEnemiesDefeated: 0,
    bestClearTimeSec: null,
    gachaTickets: 5,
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
    const clampLv = (v: unknown, fallback = 1) =>
      Math.min(MAX_DUNGEON_LEVEL, Math.max(1, typeof v === 'number' ? Math.floor(v) : fallback));
    const legacyLv = clampLv(parsed.maxUnlockedLevel, 1);
    const normalLv = clampLv(parsed.maxUnlockedLevelByMode?.NORMAL, legacyLv);
    const hardLv = clampLv(parsed.maxUnlockedLevelByMode?.HARD, 1);
    const normalClear = Boolean(parsed.hasClearedAllByMode?.NORMAL ?? parsed.hasClearedAllLevels);
    const hardClear = Boolean(parsed.hasClearedAllByMode?.HARD);
    return {
      maxUnlockedLevel: Math.max(normalLv, hardLv),
      hasClearedAllLevels: normalClear || hardClear,
      maxUnlockedLevelByMode: { NORMAL: normalLv, HARD: hardLv },
      hasClearedAllByMode: { NORMAL: normalClear, HARD: hardClear },
      totalClears: parsed.totalClears ?? 0,
      totalRescues: parsed.totalRescues ?? 0,
      totalEnemiesDefeated: parsed.totalEnemiesDefeated ?? 0,
      bestClearTimeSec: parsed.bestClearTimeSec ?? null,
      gachaTickets: Math.max(0, parsed.gachaTickets ?? 5),
      seenEnemyIds: Array.isArray(parsed.seenEnemyIds) ? parsed.seenEnemyIds : [],
      collectedItemKeys: Array.isArray(parsed.collectedItemKeys) ? parsed.collectedItemKeys : [],
    };
  } catch {
    return getDefaultProgression();
  }
}

export function resetDungeonLevelProgress(
  prev: ProgressionData,
  mode: MapPattern = 'NORMAL'
): ProgressionData {
  const nextByMode: Record<MapPattern, number> = {
    ...prev.maxUnlockedLevelByMode,
    [mode]: 1,
  };
  const next: ProgressionData = {
    ...prev,
    maxUnlockedLevelByMode: nextByMode,
    maxUnlockedLevel: Math.max(nextByMode.NORMAL, nextByMode.HARD),
  };
  saveProgression(next);
  return next;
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
    mapPattern: MapPattern;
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
  const mode = params.mapPattern;
  const prevModeUnlocked = prev.maxUnlockedLevelByMode[mode] ?? 1;
  const nextModeUnlocked = params.victory
    ? Math.min(MAX_DUNGEON_LEVEL, Math.max(prevModeUnlocked, params.dungeonLevel + 1))
    : prevModeUnlocked;
  const nextUnlockedByMode: Record<MapPattern, number> = {
    ...prev.maxUnlockedLevelByMode,
    [mode]: nextModeUnlocked,
  };
  const nextClearedByMode: Record<MapPattern, boolean> = {
    ...prev.hasClearedAllByMode,
    [mode]:
      prev.hasClearedAllByMode[mode] ||
      (params.victory && params.dungeonLevel >= MAX_DUNGEON_LEVEL),
  };

  const bestTime = params.victory
    ? prev.bestClearTimeSec === null
      ? params.clearTimeSec
      : Math.min(prev.bestClearTimeSec, params.clearTimeSec)
    : prev.bestClearTimeSec;

  const next: ProgressionData = {
    maxUnlockedLevel: Math.max(nextUnlockedByMode.NORMAL, nextUnlockedByMode.HARD),
    hasClearedAllLevels: nextClearedByMode.NORMAL || nextClearedByMode.HARD,
    maxUnlockedLevelByMode: nextUnlockedByMode,
    hasClearedAllByMode: nextClearedByMode,
    totalClears: prev.totalClears + (params.victory ? 1 : 0),
    totalRescues: prev.totalRescues + params.rescueCount,
    totalEnemiesDefeated: prev.totalEnemiesDefeated + params.enemiesDefeated,
    bestClearTimeSec: bestTime,
    gachaTickets: prev.gachaTickets + (params.victory ? 2 : 1),
    seenEnemyIds: Array.from(enemySet),
    collectedItemKeys: Array.from(itemSet),
  };

  saveProgression(next);
  return {
    next,
    newUnlockedLevel: nextModeUnlocked > prevModeUnlocked,
    newCatalogCount: Math.max(0, afterCount - beforeCount),
  };
}

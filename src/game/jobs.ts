import { AnyJobId, JobDefinition, JobId, PartyMemberDraft } from './types';

export const JOB_DEFINITIONS: Record<AnyJobId, JobDefinition> = {
  HERO: {
    id: 'HERO',
    implemented: true,
    name: '勇者',
    role: 'VANGUARD',
    emoji: '⚔️',
    accentColor: '#f59e0b',
    maxHp: 120,
    maxMp: 4,
    atk: 20,
    def: 8,
    speed: 1.05,
    inspectSpeed: 1.0,
    skillSummary: '魔王特攻(1.5倍)・同室の精神力低下抑制',
    defaultNames: ['アルト', 'レオン', 'ソラ'],
  },
  WARRIOR: {
    id: 'WARRIOR',
    implemented: true,
    name: '戦士',
    role: 'VANGUARD',
    emoji: '🪓',
    accentColor: '#f97316',
    maxHp: 145,
    maxMp: 2,
    atk: 23,
    def: 10,
    speed: 0.92,
    inspectSpeed: 0.4,
    skillSummary: '障害物破壊・高HPタフネス（調査は超苦手）',
    defaultNames: ['ガルド', 'ボルグ', 'バルク'],
  },
  KNIGHT: {
    id: 'KNIGHT',
    implemented: true,
    name: '騎士',
    role: 'VANGUARD',
    emoji: '🛡️',
    accentColor: '#38bdf8',
    maxHp: 140,
    maxMp: 3,
    atk: 16,
    def: 14,
    speed: 0.95,
    inspectSpeed: 0.52,
    skillSummary: '同室の味方をかばう・精神力抑制（調査は少し苦手）',
    defaultNames: ['セシル', 'ロラン', 'エドガー'],
  },
  MAGE: {
    id: 'MAGE',
    implemented: true,
    name: '魔法使い',
    role: 'MAGIC_SUPPORT',
    emoji: '🧙‍♀️',
    accentColor: '#c084fc',
    maxHp: 82,
    maxMp: 7,
    atk: 28,
    def: 4,
    speed: 0.98,
    inspectSpeed: 1.1,
    skillSummary: '開幕高火力魔法・打たれ弱い',
    defaultNames: ['リナ', 'ミーア', 'セリア'],
  },
  PRIEST: {
    id: 'PRIEST',
    implemented: true,
    name: '僧侶',
    role: 'MAGIC_SUPPORT',
    emoji: '✨',
    accentColor: '#34d399',
    maxHp: 96,
    maxMp: 8,
    atk: 12,
    def: 7,
    speed: 0.96,
    inspectSpeed: 1.05,
    skillSummary: 'HP＆毒回復・精神力を微回復',
    defaultNames: ['エルナ', 'ルカ', 'クレア'],
  },
  SAGE: {
    id: 'SAGE',
    implemented: true,
    name: '賢者',
    role: 'MAGIC_SUPPORT',
    emoji: '🔮',
    accentColor: '#818cf8',
    maxHp: 94,
    maxMp: 7,
    atk: 21,
    def: 6,
    speed: 0.95,
    inspectSpeed: 1.25,
    skillSummary: '瘴気を1マス遠くから感知・攻防万能',
    defaultNames: ['ノア', 'ヴァイス', 'オリビア'],
  },
  THIEF: {
    id: 'THIEF',
    implemented: true,
    name: '盗賊',
    role: 'EXPLORER',
    emoji: '🗡️',
    accentColor: '#22d3ee',
    maxHp: 95,
    maxMp: 3,
    atk: 18,
    def: 6,
    speed: 1.38,
    inspectSpeed: 1.45,
    skillSummary: '超高速移動・罠解除＆調査が得意',
    defaultNames: ['ジタン', 'カイト', 'シェイド'],
  },
  SCHOLAR: {
    id: 'SCHOLAR',
    implemented: true,
    name: '学者',
    role: 'EXPLORER',
    emoji: '📚',
    accentColor: '#60a5fa',
    maxHp: 88,
    maxMp: 5,
    atk: 13,
    def: 6,
    speed: 0.95,
    inspectSpeed: 1.9,
    skillSummary: '怪しい壁の調査が最速・発見率UP',
    defaultNames: ['テオ', 'アリス', 'ハンス'],
  },
  JESTER: {
    id: 'JESTER',
    implemented: true,
    name: '遊び人',
    role: 'TRICKSTER',
    emoji: '🃏',
    accentColor: '#fb7185',
    maxHp: 98,
    maxMp: 4,
    atk: 15,
    def: 5,
    speed: 1.12,
    inspectSpeed: 0.48,
    skillSummary: 'ミス＆奇跡の会心（飽きっぽく調査は苦手）',
    defaultNames: ['ピッポ', 'ラッキー', 'チャロ'],
  },
  BARD: {
    id: 'BARD',
    implemented: true,
    name: '吟遊詩人',
    role: 'TRICKSTER',
    emoji: '🎵',
    accentColor: '#f472b6',
    maxHp: 92,
    maxMp: 6,
    atk: 14,
    def: 6,
    speed: 1.08,
    inspectSpeed: 1.1,
    skillSummary: '同室の味方に火力バフ＆精神力を継続回復',
    defaultNames: ['ミロ', 'フィオナ', 'ライラ'],
  },

  // === 追加実装された6職業（全16職フル実装！） ===
  MARTIAL_ARTIST: {
    id: 'MARTIAL_ARTIST',
    implemented: true,
    name: '武闘家',
    role: 'VANGUARD',
    emoji: '🥊',
    accentColor: '#ef4444',
    maxHp: 118,
    maxMp: 4,
    atk: 24,
    def: 8,
    speed: 1.24,
    inspectSpeed: 0.72,
    skillSummary: '35%で怒涛の2連撃＆高会心・高速前衛',
    defaultNames: ['ケン', 'リュウ', 'メイリン'],
  },
  SUMMONER: {
    id: 'SUMMONER',
    implemented: true,
    name: '召喚士',
    role: 'MAGIC_SUPPORT',
    emoji: '🐉',
    accentColor: '#a855f7',
    maxHp: 88,
    maxMp: 8,
    atk: 23,
    def: 6,
    speed: 0.96,
    inspectSpeed: 1.15,
    skillSummary: '精霊召喚で高火力＋自己バリア・単独戦が得意',
    defaultNames: ['ユナ', 'セフィ', 'アルカ'],
  },
  HUNTER: {
    id: 'HUNTER',
    implemented: true,
    name: '狩人',
    role: 'EXPLORER',
    emoji: '🏹',
    accentColor: '#84cc16',
    maxHp: 102,
    maxMp: 4,
    atk: 21,
    def: 7,
    speed: 1.2,
    inspectSpeed: 1.38,
    skillSummary: '超広視界(半径6)・罠回避＆先制必中矢',
    defaultNames: ['ロビン', 'シルビア', 'ホーク'],
  },
  NINJA: {
    id: 'NINJA',
    implemented: true,
    name: '忍者',
    role: 'EXPLORER',
    emoji: '🥷',
    accentColor: '#64748b',
    maxHp: 96,
    maxMp: 5,
    atk: 22,
    def: 7,
    speed: 1.44,
    inspectSpeed: 1.32,
    skillSummary: '最速移動・罠解除＆煙玉なしで自動緊急離脱',
    defaultNames: ['ハヤテ', 'カゲロウ', 'ツバメ'],
  },
  MERCHANT: {
    id: 'MERCHANT',
    implemented: true,
    name: '商人',
    role: 'TRICKSTER',
    emoji: '💰',
    accentColor: '#eab308',
    maxHp: 100,
    maxMp: 4,
    atk: 15,
    def: 8,
    speed: 1.04,
    inspectSpeed: 1.48,
    skillSummary: 'アイテム枠+1(最大3)・宝箱から武装発見率大幅UP',
    defaultNames: ['トルネ', 'マルコ', 'コレット'],
  },
  FORTUNE_TELLER: {
    id: 'FORTUNE_TELLER',
    implemented: true,
    name: '占い師',
    role: 'TRICKSTER',
    emoji: '🌙',
    accentColor: '#e879f9',
    maxHp: 90,
    maxMp: 7,
    atk: 16,
    def: 6,
    speed: 1.0,
    inspectSpeed: 1.42,
    skillSummary: '定期的に魔王の方角を自動占断＆周囲の精神力回復',
    defaultNames: ['ルナ', 'ステラ', 'セラフィ'],
  },
};

export const MVP_JOB_IDS: JobId[] = [
  'HERO',
  'WARRIOR',
  'KNIGHT',
  'MAGE',
  'PRIEST',
  'SAGE',
  'THIEF',
  'SCHOLAR',
  'JESTER',
  'BARD',
  'MARTIAL_ARTIST',
  'SUMMONER',
  'HUNTER',
  'NINJA',
  'MERCHANT',
  'FORTUNE_TELLER',
];

export const DEFAULT_PARTY_JOBS: JobId[] = [
  'HERO',
  'KNIGHT',
  'MAGE',
  'PRIEST',
  'SCHOLAR',
  'BARD',
];

/** 全勇者共通の豊富なランダムファンタジー名プール（毎回ランダムに命名！） */
export const RANDOM_HERO_NAME_POOL: string[] = [
  'アルト', 'レオン', 'ソラ', 'カイン', 'セシル', 'ロラン', 'エドガー', 'ガルド',
  'ボルグ', 'バルク', 'リナ', 'ミーア', 'セリア', 'エルナ', 'ルカ', 'クレア',
  'ノア', 'ヴァイス', 'オリビア', 'ジタン', 'カイト', 'シェイド', 'テオ', 'アリス',
  'ハンス', 'ピッポ', 'ラッキー', 'チャロ', 'ミロ', 'フィオナ', 'ライラ', 'ケン',
  'リュウ', 'メイリン', 'ユナ', 'セフィ', 'アルカ', 'ロビン', 'シルビア', 'ホーク',
  'ハヤテ', 'カゲロウ', 'ツバメ', 'トルネ', 'マルコ', 'コレット', 'ルナ', 'ステラ',
  'セラフィ', 'アレス', 'クロエ', 'ジーク', 'ノエル', 'レイナ', 'シオン', 'ダリウス',
  'フレイ', 'エミリア', 'ザック', 'リディア', 'レン', 'イリス', 'オルフェ', 'ヴィオラ',
  'バルト', 'ニコル', 'ユリウス', 'マリー', 'ラルフ', 'ティナ', 'エルリック', 'モニカ',
  'グレン', 'サラ', 'フェリクス', 'コハク', 'サクラ', 'ライアン', 'ミレイユ', 'トウマ',
];

export function pickRandomHeroName(usedNames: Set<string>): string {
  const available = RANDOM_HERO_NAME_POOL.filter((n) => !usedNames.has(n));
  if (available.length > 0) {
    const picked = available[Math.floor(Math.random() * available.length)];
    usedNames.add(picked);
    return picked;
  }
  const fallback = `勇者${usedNames.size + 1}`;
  usedNames.add(fallback);
  return fallback;
}

/**
 * レベルごとに勇者一行6名を全16職からランダム編成＋ランダム命名！
 * 前衛・魔法回復・探索のバランスが崩れすぎないよう各ロールから最低1名を含めて選出する。
 */
export function generateRandomPartyDraft(): PartyMemberDraft[] {
  const pickOne = (arr: JobId[], exclude: Set<JobId>): JobId => {
    const pool = arr.filter((j) => !exclude.has(j));
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    exclude.add(chosen);
    return chosen;
  };

  const chosenJobs = new Set<JobId>();
  const vanguards = MVP_JOB_IDS.filter((j) => JOB_DEFINITIONS[j].role === 'VANGUARD');
  const supports = MVP_JOB_IDS.filter((j) => JOB_DEFINITIONS[j].role === 'MAGIC_SUPPORT');
  const explorers = MVP_JOB_IDS.filter((j) => JOB_DEFINITIONS[j].role === 'EXPLORER');

  const picked: JobId[] = [
    pickOne(vanguards, chosenJobs),
    pickOne(vanguards, chosenJobs),
    pickOne(supports, chosenJobs),
    pickOne(explorers, chosenJobs),
  ];

  while (picked.length < 6) {
    picked.push(pickOne(MVP_JOB_IDS, chosenJobs));
  }

  // 初期並びもシャッフル（直後の「並び順決定パート」で王様が自由に並べ替えられる！）
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  const usedNames = new Set<string>();
  return picked.map((jobId, idx) => ({
    id: `draft_${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
    jobId,
    name: pickRandomHeroName(usedNames),
  }));
}

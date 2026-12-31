import { AnyJobId, Hero, HeroRarity, JobDefinition, JobId, PartyMemberDraft, SquadId } from './types';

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
    defaultNames: ['アルフレッド', 'ロラン', 'エドガー'],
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
    defaultNames: ['ヴァル', 'カイト', 'シェイド'],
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
    defaultNames: ['ミオ', 'リラ', 'アルカ'],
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
    defaultNames: ['バジル', 'マルコ', 'コレット'],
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
  PALADIN: {
    id: 'PALADIN',
    implemented: true,
    name: '聖騎士',
    role: 'VANGUARD',
    emoji: '⚜️',
    accentColor: '#fbbf24',
    maxHp: 138,
    maxMp: 6,
    atk: 18,
    def: 12,
    speed: 0.96,
    inspectSpeed: 0.92,
    skillSummary: '仲間かばう＋聖光ヒール＆対魔王特攻(+25%)の鉄壁聖戦士',
    defaultNames: ['セレス', 'ガウェイン', 'シャルル'],
  },
  DARK_KNIGHT: {
    id: 'DARK_KNIGHT',
    implemented: true,
    name: '暗黒騎士',
    role: 'VANGUARD',
    emoji: '🖤',
    accentColor: '#a855f7',
    maxHp: 124,
    maxMp: 5,
    atk: 26,
    def: 8,
    speed: 1.06,
    inspectSpeed: 0.85,
    skillSummary: '与ダメ25%HP吸収の暗黒斬撃で単独継戦に極めて強い',
    defaultNames: ['ゼクス', 'レイヴン', 'カイル'],
  },
  DRAGOON: {
    id: 'DRAGOON',
    implemented: true,
    name: '竜騎士',
    role: 'VANGUARD',
    emoji: '🐉',
    accentColor: '#0ea5e9',
    maxHp: 122,
    maxMp: 4,
    atk: 24,
    def: 9,
    speed: 1.24,
    inspectSpeed: 0.95,
    skillSummary: '高速移動＆跳躍大ダメージで強敵・魔王へ大打撃！',
    defaultNames: ['アベル', '竜馬', 'ランス'],
  },
  ALCHEMIST: {
    id: 'ALCHEMIST',
    implemented: true,
    name: '錬金術師',
    role: 'MAGIC_SUPPORT',
    emoji: '⚗️',
    accentColor: '#10b981',
    maxHp: 96,
    maxMp: 6,
    atk: 16,
    def: 7,
    speed: 1.04,
    inspectSpeed: 1.4,
    skillSummary: '探索中に自動でエリクサーや爆弾を調合生成する万能支援',
    defaultNames: ['クララ', 'パラケルス', 'ミント'],
  },
  NECROMANCER: {
    id: 'NECROMANCER',
    implemented: true,
    name: '死霊術師',
    role: 'MAGIC_SUPPORT',
    emoji: '💀',
    accentColor: '#8b5cf6',
    maxHp: 92,
    maxMp: 8,
    atk: 23,
    def: 6,
    speed: 0.98,
    inspectSpeed: 1.2,
    skillSummary: '敵を倒すほど魂を吸収して永続強化＆高火力闇魔法！',
    defaultNames: ['モルガン', 'リリス', 'クロウ'],
  },
  SAMURAI: {
    id: 'SAMURAI',
    implemented: true,
    name: '侍',
    role: 'VANGUARD',
    emoji: '⚔️',
    accentColor: '#ef4444',
    maxHp: 118,
    maxMp: 4,
    atk: 25,
    def: 9,
    speed: 1.16,
    inspectSpeed: 0.92,
    skillSummary: '居合の超会心一閃(2.1倍)＆瘴気に動じない鉄の精神力',
    defaultNames: ['ムサシ', 'コジロウ', 'カエデ'],
  },
  DANCER: {
    id: 'DANCER',
    implemented: true,
    name: '踊り子',
    role: 'TRICKSTER',
    emoji: '💃',
    accentColor: '#ec4899',
    maxHp: 94,
    maxMp: 6,
    atk: 16,
    def: 6,
    speed: 1.32,
    inspectSpeed: 1.18,
    skillSummary: '華麗な舞いで周囲の仲間の移動＆攻撃速度と士気を大幅UP！',
    defaultNames: ['プリム', 'エメラルド', 'マイ'],
  },
  ENGINEER: {
    id: 'ENGINEER',
    implemented: true,
    name: '魔導技師',
    role: 'EXPLORER',
    emoji: '🔧',
    accentColor: '#06b6d4',
    maxHp: 102,
    maxMp: 5,
    atk: 19,
    def: 8,
    speed: 1.18,
    inspectSpeed: 1.65,
    skillSummary: '罠自動解除・最速の怪しい壁解析＆魔導キャノン砲撃！',
    defaultNames: ['ギル', 'ニコラ', 'メカ子'],
  },
  VALKYRIE: {
    id: 'VALKYRIE',
    implemented: true,
    name: '戦乙女',
    role: 'VANGUARD',
    emoji: '🪽',
    accentColor: '#38bdf8',
    maxHp: 136,
    maxMp: 5,
    atk: 23,
    def: 11,
    speed: 1.2,
    inspectSpeed: 0.9,
    skillSummary: '聖槍突撃・魔王特攻＆戦闘中に味方を聖光回復！',
    defaultNames: ['ヒルデ', 'ブリュン', 'セレス'],
  },
  CHRONOMANCER: {
    id: 'CHRONOMANCER',
    implemented: true,
    name: '時魔導士',
    role: 'MAGIC_SUPPORT',
    emoji: '⏳',
    accentColor: '#67e8f9',
    maxHp: 90,
    maxMp: 8,
    atk: 24,
    def: 5,
    speed: 1.25,
    inspectSpeed: 1.35,
    skillSummary: '時空加速＆氷雷魔法！同室の味方の行動を高速化',
    defaultNames: ['クロノ', 'ティオ', 'アウラ'],
  },
  GUNNER: {
    id: 'GUNNER',
    implemented: true,
    name: '魔導銃士',
    role: 'EXPLORER',
    emoji: '🔫',
    accentColor: '#f43f5e',
    maxHp: 96,
    maxMp: 5,
    atk: 26,
    def: 5,
    speed: 1.22,
    inspectSpeed: 1.12,
    skillSummary: '高会心の雷撃魔導弾＆超連射で強敵を撃ち抜く！',
    defaultNames: ['バレット', 'スカーレット', 'リック'],
  },
  BEASTMASTER: {
    id: 'BEASTMASTER',
    implemented: true,
    name: '魔獣使い',
    role: 'EXPLORER',
    emoji: '🐾',
    accentColor: '#22c55e',
    maxHp: 124,
    maxMp: 4,
    atk: 22,
    def: 8,
    speed: 1.24,
    inspectSpeed: 1.3,
    skillSummary: '相棒魔獣の連携追撃＆罠察知・孤立しても士気が下がりにくい',
    defaultNames: ['フェン', 'レオナ', 'ガロウ'],
  },
  RUNE_KNIGHT: {
    id: 'RUNE_KNIGHT',
    implemented: true,
    name: 'ルーン騎士',
    role: 'VANGUARD',
    emoji: '🔷',
    accentColor: '#60a5fa',
    maxHp: 138,
    maxMp: 6,
    atk: 22,
    def: 12,
    speed: 1.04,
    inspectSpeed: 0.95,
    skillSummary: '雷炎ルーン剣＆魔法障壁！攻防万能の対魔王エリート',
    defaultNames: ['ルーク', 'ジークハルト', 'アイリス'],
  },
  ASTROLOGER: {
    id: 'ASTROLOGER',
    implemented: true,
    name: '星詠み',
    role: 'MAGIC_SUPPORT',
    emoji: '🌌',
    accentColor: '#c084fc',
    maxHp: 88,
    maxMp: 8,
    atk: 22,
    def: 5,
    speed: 1.02,
    inspectSpeed: 1.4,
    skillSummary: '星導で魔王の方角を自動感知＆星光メテオで援護！',
    defaultNames: ['アストラ', 'オリオン', 'リリカ'],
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
  'PALADIN',
  'DARK_KNIGHT',
  'DRAGOON',
  'ALCHEMIST',
  'NECROMANCER',
  'SAMURAI',
  'DANCER',
  'ENGINEER',
  'VALKYRIE',
  'CHRONOMANCER',
  'GUNNER',
  'BEASTMASTER',
  'RUNE_KNIGHT',
  'ASTROLOGER',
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
  'アルト', 'レオン', 'ソラ', 'アベル', 'アルフレッド', 'ロラン', 'エドガー', 'ガルド',
  'ボルグ', 'バルク', 'リナ', 'ミーア', 'セリア', 'エルナ', 'ルカ', 'クレア',
  'ノア', 'ヴァイス', 'オリビア', 'ヴァル', 'カイト', 'シェイド', 'テオ', 'アリス',
  'ハンス', 'ピッポ', 'ラッキー', 'チャロ', 'ミロ', 'フィオナ', 'ライラ', 'ケン',
  'リュウ', 'メイリン', 'ミオ', 'リラ', 'アルカ', 'ロビン', 'シルビア', 'ホーク',
  'ハヤテ', 'カゲロウ', 'ツバメ', 'バジル', 'マルコ', 'コレット', 'ルナ', 'ステラ',
  'セラフィ', 'アレス', 'クロエ', 'ジーク', 'ノエル', 'レイナ', 'シオン', 'ダリウス',
  'フレイ', 'エミリア', 'ザック', 'リディア', 'レン', 'イリス', 'オルフェ', 'ヴィオラ',
  'バルト', 'ニコル', 'ユリウス', 'マリー', 'ラルフ', 'ティナ', 'エルリック', 'モニカ',
  'グレン', 'サラ', 'フェリクス', 'コハク', 'サクラ', 'ライアン', 'ミレイユ', 'トウマ',
  'クララ', 'ギル', 'レイヴン',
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

const TALENTS_BY_RARITY: Record<HeroRarity, Array<{ title: string; summary: string }>> = {
  SSR: [
    { title: '伝説の神童', summary: '全能力1.42倍・高速探索＆鉄の精神力！単独無双エース' },
    { title: '一騎当千の天才', summary: '全能力1.42倍・圧倒的火力と調査眼を持つ王国の至宝' },
    { title: '選ばれし覇者', summary: '全能力1.42倍・ピンチでも全く動じない最強の切り札' },
  ],
  SR: [
    { title: '王宮精鋭', summary: '全能力1.20倍・攻防スピードすべて高水準な頼れる主力' },
    { title: '歴戦の猛者', summary: '全能力1.20倍・単独探索も安心して任せられるベテラン' },
    { title: '秀才冒険者', summary: '全能力1.20倍・調査が速く精神力も安定している優等生' },
  ],
  R: [
    { title: '一人前', summary: 'クセのない標準的な能力の堅実な冒険者' },
    { title: '王国正規兵', summary: 'バランスの取れた平均的な実力の持ち主' },
  ],
  N: [
    { title: 'ちょっと頼りない見習い', summary: '能力0.82倍・たまに攻撃を外し、すぐ弱気になる' },
    { title: 'ビビリな新米', summary: '能力0.82倍・1人だとすぐ心が折れやすい。介護推奨' },
  ],
  C: [
    { title: '超ポンコツ', summary: '能力0.62倍・28%でズッコケてミス＆調査超遅い問題児！' },
    { title: '口だけ番長', summary: '能力0.62倍・大口を叩くが戦力外。すぐ泣いて逃げ出す！' },
    { title: '方向音痴の極み', summary: '能力0.62倍・よく迷子になり罠も踏みまくるお荷物キャラ！' },
    { title: '戦力外ルーキー', summary: '能力0.62倍・戦闘も調査もダメダメだが奇跡を起こすかも…？' },
  ],
};

export function rollHeroRarity(): HeroRarity {
  const r = Math.random();
  if (r < 0.13) return 'SSR';
  if (r < 0.35) return 'SR';
  if (r < 0.64) return 'R';
  if (r < 0.82) return 'N';
  return 'C';
}

export function createDraftMember(
  jobId: JobId,
  usedNames: Set<string>,
  forcedRarity?: HeroRarity,
  idx = 0
): PartyMemberDraft {
  const rarity = forcedRarity ?? rollHeroRarity();
  const talentList = TALENTS_BY_RARITY[rarity];
  const talent = talentList[Math.floor(Math.random() * talentList.length)];
  return {
    id: `draft_${Date.now()}_${idx}_${Math.floor(Math.random() * 10000)}`,
    jobId,
    name: pickRandomHeroName(usedNames),
    rarity,
    talentTitle: talent.title,
    talentSummary: talent.summary,
    squadId: null,
  };
}

/**
 * レベルごと＆王家の召喚ガチャで勇者一行6名をランダム編成＋才能ガチャ抽選！
 * 超有能（SSR/SR）と超無能ポンコツ（C/N）のドラマチックな格差が生まれる！
 */
export function generateRandomPartyDraft(guaranteeHighContrast = true): PartyMemberDraft[] {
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

  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  const rarities: HeroRarity[] = picked.map(() => rollHeroRarity());
  // ガチャのドラマ性確保：有能枠(SSR/SR)とポンコツ枠(C)が混ざる絶妙な格差を演出
  if (guaranteeHighContrast) {
    if (!rarities.some((r) => r === 'SSR' || r === 'SR')) {
      rarities[Math.floor(Math.random() * 6)] = Math.random() < 0.45 ? 'SSR' : 'SR';
    }
    if (!rarities.some((r) => r === 'C' || r === 'N')) {
      const idx = Math.floor(Math.random() * 6);
      if (rarities[idx] !== 'SSR') rarities[idx] = 'C';
    }
  }

  const usedNames = new Set<string>();
  return picked.map((jobId, idx) => createDraftMember(jobId, usedNames, rarities[idx], idx));
}

/** 解雇後の空き枠などにランダムで1名の新しい勇者を雇用する！ */
export function recruitSingleRandomHero(
  existingMembers: Array<PartyMemberDraft | null>,
  slotIdx = 0
): PartyMemberDraft {
  const usedNames = new Set<string>();
  const usedJobs = new Set<JobId>();
  existingMembers.forEach((m) => {
    if (m) {
      usedNames.add(m.name);
      usedJobs.add(m.jobId);
    }
  });
  const preferredJobs = MVP_JOB_IDS.filter((j) => !usedJobs.has(j));
  const jobPool = preferredJobs.length > 0 ? preferredJobs : MVP_JOB_IDS;
  const chosenJob = jobPool[Math.floor(Math.random() * jobPool.length)];
  const draft = createDraftMember(chosenJob, usedNames, undefined, slotIdx);
  return { ...draft, carriedOver: false };
}

/**
 * 次の魔王城レベルへ進む際、生存者を引き継ぎ（レベル・アイテムは出撃時にリセット）、
 * 戦闘不能だった枠には新しいランダム勇者を補充する！
 */
export function buildNextLevelPartyDraft(
  prevHeroes: Hero[]
): { draft: PartyMemberDraft[]; carriedCount: number; recruitedCount: number } {
  const usedNames = new Set<string>();
  const usedJobs = new Set<JobId>();
  prevHeroes.forEach((h) => {
    if (h.hp > 0) {
      usedNames.add(h.name);
      usedJobs.add(h.jobId);
    }
  });

  let carriedCount = 0;
  let recruitedCount = 0;

  const draft: PartyMemberDraft[] = prevHeroes.slice(0, 6).map((h, idx) => {
    if (h.hp > 0) {
      carriedCount += 1;
      const talentList = TALENTS_BY_RARITY[h.rarity];
      const matched = talentList.find((t) => t.title === h.talentTitle) ?? talentList[0];
      return {
        id: `carry_${h.id}_${Date.now()}`,
        jobId: h.jobId,
        name: h.name,
        rarity: h.rarity,
        talentTitle: h.talentTitle,
        talentSummary: matched?.summary ?? '',
        squadId: (h.squadId === 'A' || h.squadId === 'B' || h.squadId === 'C' ? h.squadId : null) as SquadId,
        carriedOver: true,
      };
    }

    recruitedCount += 1;
    const jobPool = MVP_JOB_IDS.filter((j) => !usedJobs.has(j));
    const chosenJob = (jobPool.length > 0 ? jobPool : MVP_JOB_IDS)[
      Math.floor(Math.random() * (jobPool.length > 0 ? jobPool.length : MVP_JOB_IDS.length))
    ];
    usedJobs.add(chosenJob);
    const fresh = createDraftMember(chosenJob, usedNames, undefined, idx);
    return {
      ...fresh,
      squadId: (h.squadId === 'A' || h.squadId === 'B' || h.squadId === 'C' ? h.squadId : null) as SquadId,
      carriedOver: false,
    };
  });

  return { draft, carriedCount, recruitedCount };
}

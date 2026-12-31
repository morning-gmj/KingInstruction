export type GamePhase = 'LOBBY' | 'LINEUP' | 'EXPLORING' | 'BOSS_BATTLE' | 'RESULT' | 'ENDING';

export const MAX_DUNGEON_LEVEL = 10;

export type ExploreStage = 'EARLY' | 'MID' | 'LATE';

export type MapPattern = 'NORMAL' | 'HARD';

export const MAP_PATTERN_LABELS: Record<MapPattern, string> = {
  NORMAL: 'ノーマル',
  HARD: 'ハード',
};

/** 100×100 迷路グリッドの各タイル種別 */
export type TileKind = 'WALL' | 'SUSPICIOUS_WALL' | 'FLOOR' | 'HIDDEN_PASSAGE';

export type RoomType =
  | 'START'
  | 'NORMAL'
  | 'ENEMY'
  | 'STRONG_ENEMY'
  | 'TREASURE'
  | 'MIMIC'
  | 'TRAP'
  | 'HIDDEN_DOOR'
  | 'DEMON_LORD';

export type EnemySpriteId =
  | 'bat'
  | 'rat'
  | 'mushroom'
  | 'imp'
  | 'goblin'
  | 'skeleton'
  | 'slime'
  | 'armor'
  | 'mimic'
  | 'wolf'
  | 'dark_knight'
  | 'mage_lord'
  | 'minotaur'
  | 'dragon'
  | 'vampire'
  | 'gargoyle'
  | 'lich'
  | 'behemoth'
  | 'orc'
  | 'ghost'
  | 'spider'
  | 'golem'
  | 'medusa'
  | 'cerberus'
  | 'reaper'
  | 'phoenix'
  | 'hydra'
  | 'kobold'
  | 'mummy'
  | 'succubus'
  | 'wyvern'
  | 'kraken'
  | 'chimera'
  | 'fallen_angel'
  | 'titan'
  | 'metal_slime'
  | 'golden_mimic'
  | 'crystal_fairy'
  | 'abyss_wyrm'
  | 'death_emperor'
  | 'chaos_golem'
  | 'goblin_mage'
  | 'slime_king_jr'
  | 'harpy'
  | 'lizardman'
  | 'basilisk'
  | 'treant'
  | 'dullahan'
  | 'banshee'
  | 'ifrit'
  | 'leviathan'
  | 'valkyrie_dark'
  | 'rainbow_carbuncle'
  | 'void_monarch'
  | 'frost_slime'
  | 'bone_archer'
  | 'sand_scorpion'
  | 'magma_salamander'
  | 'clockwork_knight'
  | 'crystal_golem'
  | 'storm_griffin'
  | 'necro_dragon'
  | 'starlight_mimic'
  | 'star_eater'
  | 'demon_lord';

export type TrapKind = 'SNARE' | 'POISON' | 'TELEPORT' | 'WIND';

export type FacingDir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

/** ガチャ才能ランク（超有能SSR 〜 超ポンコツ無能Cまで明確な格差！） */
export type HeroRarity = 'SSR' | 'SR' | 'R' | 'N' | 'C';

export interface RarityMeta {
  rarity: HeroRarity;
  label: string;
  shortLabel: string;
  stars: string;
  statMult: number;
  speedMult: number;
  inspectMult: number;
  mentalResist: number;
  clumsyMissChance: number;
  badgeClass: string;
  borderClass: string;
}

export const RARITY_META: Record<HeroRarity, RarityMeta> = {
  SSR: {
    rarity: 'SSR',
    label: '超有能・伝説級',
    shortLabel: 'SSR',
    stars: '★★★★★',
    statMult: 1.42,
    speedMult: 1.22,
    inspectMult: 1.5,
    mentalResist: 0.55,
    clumsyMissChance: 0,
    badgeClass: 'bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-slate-950',
    borderClass: 'border-amber-300 shadow-[0_0_16px_rgba(250,204,21,0.6)]',
  },
  SR: {
    rarity: 'SR',
    label: '有能・王宮精鋭',
    shortLabel: 'SR',
    stars: '★★★★',
    statMult: 1.2,
    speedMult: 1.1,
    inspectMult: 1.22,
    mentalResist: 0.78,
    clumsyMissChance: 0,
    badgeClass: 'bg-amber-400 text-slate-950',
    borderClass: 'border-amber-400/80',
  },
  R: {
    rarity: 'R',
    label: '標準・一人前',
    shortLabel: 'R',
    stars: '★★★',
    statMult: 1.0,
    speedMult: 1.0,
    inspectMult: 1.0,
    mentalResist: 1.0,
    clumsyMissChance: 0.02,
    badgeClass: 'bg-sky-500 text-white',
    borderClass: 'border-sky-400/70',
  },
  N: {
    rarity: 'N',
    label: '頼りない見習い',
    shortLabel: 'N',
    stars: '★★',
    statMult: 0.82,
    speedMult: 0.9,
    inspectMult: 0.76,
    mentalResist: 1.28,
    clumsyMissChance: 0.1,
    badgeClass: 'bg-slate-600 text-slate-100',
    borderClass: 'border-slate-500',
  },
  C: {
    rarity: 'C',
    label: '超無能・ポンコツ',
    shortLabel: 'C',
    stars: '★',
    statMult: 0.62,
    speedMult: 0.78,
    inspectMult: 0.45,
    mentalResist: 1.65,
    clumsyMissChance: 0.28,
    badgeClass: 'bg-rose-900 text-rose-200 border border-rose-400/60',
    borderClass: 'border-rose-700/80',
  },
};

/** 全30職プレイアブル実装！ */
export type JobId =
  | 'HERO'
  | 'WARRIOR'
  | 'KNIGHT'
  | 'MAGE'
  | 'PRIEST'
  | 'SAGE'
  | 'THIEF'
  | 'SCHOLAR'
  | 'JESTER'
  | 'BARD'
  | 'MARTIAL_ARTIST'
  | 'SUMMONER'
  | 'HUNTER'
  | 'NINJA'
  | 'MERCHANT'
  | 'FORTUNE_TELLER'
  | 'PALADIN'
  | 'DARK_KNIGHT'
  | 'DRAGOON'
  | 'ALCHEMIST'
  | 'NECROMANCER'
  | 'SAMURAI'
  | 'DANCER'
  | 'ENGINEER'
  | 'VALKYRIE'
  | 'CHRONOMANCER'
  | 'GUNNER'
  | 'BEASTMASTER'
  | 'RUNE_KNIGHT'
  | 'ASTROLOGER';

export type AnyJobId = JobId;

export type SquadId = 'A' | 'B' | 'C' | null;

/** 出撃前・並び順決定で扱うメンバー原案 */
export interface PartyMemberDraft {
  id: string;
  jobId: JobId;
  name: string;
  rarity: HeroRarity;
  talentTitle: string;
  talentSummary: string;
  /** 自由な班分け（null=単独、'A'/'B'/'C'=各班。1人+5人や2+4など完全自由！） */
  squadId: SquadId;
  /** 前の魔王城から生存引き継ぎされた勇者かどうか（レベル・アイテムはリセット） */
  carriedOver?: boolean;
}

export type JobRole = 'VANGUARD' | 'MAGIC_SUPPORT' | 'EXPLORER' | 'TRICKSTER';

export interface JobDefinition {
  id: AnyJobId;
  implemented: boolean;
  name: string;
  role: JobRole;
  emoji: string;
  accentColor: string;
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  speed: number;
  inspectSpeed: number;
  skillSummary: string;
  defaultNames: string[];
}

export type PersonalityTrait =
  | 'AGGRESSIVE'
  | 'LOOT_LOVER'
  | 'DIRECTION_BLIND'
  | 'CAUTIOUS'
  | 'SHOW_OFF'
  | 'TEAM_PLAYER';

export const PERSONALITY_LABELS: Record<PersonalityTrait, string> = {
  AGGRESSIVE: '好戦的',
  LOOT_LOVER: '宝箱好き',
  DIRECTION_BLIND: '方向音痴',
  CAUTIOUS: '慎重派',
  SHOW_OFF: '目立ちたがり',
  TEAM_PLAYER: '仲間思い',
};

export type HeroState =
  | 'EXPLORING'
  | 'INSPECTING'
  | 'REGROUPING'
  | 'ASSISTING'
  | 'RESTING' // 休憩して体力・MP・精神力を回復中
  | 'COMBAT'
  | 'FLEEING'
  | 'LOW_MENTAL_STALL'
  | 'TRAPPED'
  | 'DEAD';

export const HERO_STATE_LABELS: Record<HeroState, string> = {
  EXPLORING: '探索',
  INSPECTING: '精査',
  REGROUPING: '合流',
  ASSISTING: '援護急行',
  RESTING: '休憩回復',
  COMBAT: '戦闘',
  FLEEING: '離脱',
  LOW_MENTAL_STALL: '弱気停滞',
  TRAPPED: '罠足止め',
  DEAD: '戦闘不能',
};

export type HeroCommand = 'EXPLORE' | 'INSPECT' | 'REST' | 'REGROUP' | 'MOVE_TO_CELL';

export type FormationMode = 'SOLO' | 'ONE_FIVE' | 'DUOS' | 'TRIOS' | 'CUSTOM';

/** 消耗品アイテム（全17種・自動使用） */
export type ItemType =
  | 'POTION'
  | 'BOMB'
  | 'COMPASS'
  | 'SMOKE_BOMB'
  | 'ANTIDOTE'
  | 'MEGA_ELIXIR'
  | 'STAR_MAP'
  | 'POWER_DRINK'
  | 'REVIVE_FEATHER'
  | 'WARP_CRYSTAL'
  | 'HOLY_WATER'
  | 'SPEED_FEATHER'
  | 'MIRROR_SHIELD'
  | 'EXP_TOME'
  | 'STAR_BOMB'
  | 'DRAGON_ELIXIR'
  | 'CHRONO_SAND';

/** 武装パワーアップ装備アイテム（全33種！レア敵や宝箱で伝説級を入手！） */
export type EquipItemType =
  | 'HOLY_SWORD'
  | 'AEGIS_SHIELD'
  | 'ARCANE_RING'
  | 'DRAGON_ARMOR'
  | 'HERO_CLOAK'
  | 'EXCALIBUR'
  | 'DEMON_AXE'
  | 'STAR_STAFF'
  | 'MYTHRIL_MAIL'
  | 'BOOTS_OF_WIND'
  | 'CROWN_OF_KING'
  | 'PHOENIX_AMULET'
  | 'GOD_SLAYER'
  | 'AEGIS_OF_GODS'
  | 'SAGE_ROBE'
  | 'LUCKY_DICE'
  | 'VAMPIRE_FANG'
  | 'DRAGON_HEART'
  | 'SUN_BLADE'
  | 'MOON_BOW'
  | 'FROST_ARMOR'
  | 'THUNDER_SPEAR'
  | 'CHAOS_GRIMOIRE'
  | 'ANGEL_HALO'
  | 'BERSERK_RING'
  | 'ROYAL_SCEPTER'
  | 'VALKYRIE_LANCE'
  | 'ARCANE_RIFLE'
  | 'ASTRO_GLOBE'
  | 'PHOENIX_CLOAK'
  | 'RUNE_GREATSHIELD'
  | 'OVERLORD_BANNER'
  | 'ABYSS_CRYSTAL_RING';

export type AnyItemType = ItemType | EquipItemType;

export interface ItemMeta {
  type: ItemType;
  name: string;
  emoji: string;
  desc: string;
  spriteKey: string;
}

export interface EquipMeta {
  type: EquipItemType;
  name: string;
  emoji: string;
  desc: string;
  spriteKey: string;
  atkBonus: number;
  defBonus: number;
  hpBonus: number;
  mpBonus: number;
  speedBonus: number;
  bossMultBonus: number;
  statText: string;
}

export const ITEM_META: Record<ItemType, ItemMeta> = {
  POTION: {
    type: 'POTION',
    name: '生命のエリクサー',
    emoji: '🧪',
    desc: 'HP低下時に自動で大幅回復',
    spriteKey: 'potion',
  },
  BOMB: {
    type: 'BOMB',
    name: '魔導爆弾',
    emoji: '💣',
    desc: '強敵に大ダメージ＆怪しい壁を爆破',
    spriteKey: 'bomb',
  },
  COMPASS: {
    type: 'COMPASS',
    name: '魔導の羅針盤',
    emoji: '🧭',
    desc: '魔王の玉座の方角を感知',
    spriteKey: 'compass',
  },
  SMOKE_BOMB: {
    type: 'SMOKE_BOMB',
    name: '忍びの煙玉',
    emoji: '💨',
    desc: '強敵から安全に離脱',
    spriteKey: 'smoke_bomb',
  },
  ANTIDOTE: {
    type: 'ANTIDOTE',
    name: '万能解毒薬',
    emoji: '💚',
    desc: '猛毒を即解毒＆HP小回復',
    spriteKey: 'antidote',
  },
  MEGA_ELIXIR: {
    type: 'MEGA_ELIXIR',
    name: '女神の秘薬',
    emoji: '🌟',
    desc: 'HP・MP・精神力を完全回復！',
    spriteKey: 'mega_elixir',
  },
  STAR_MAP: {
    type: 'STAR_MAP',
    name: '魔王城の星図',
    emoji: '🗺️',
    desc: '60秒間コンパス表示＆周囲を広域マッピング！',
    spriteKey: 'star_map',
  },
  POWER_DRINK: {
    type: 'POWER_DRINK',
    name: '鬼神の秘薬',
    emoji: '⚡',
    desc: '強敵戦で自動服用！25秒間 攻防+45%＆速度UP！',
    spriteKey: 'power_drink',
  },
  REVIVE_FEATHER: {
    type: 'REVIVE_FEATHER',
    name: '蘇生の聖羽',
    emoji: '🪶',
    desc: '倒れた仲間を即座に戦線へ蘇生する！',
    spriteKey: 'revive_feather',
  },
  WARP_CRYSTAL: {
    type: 'WARP_CRYSTAL',
    name: '集結の転移結晶',
    emoji: '🔮',
    desc: 'SOSの味方の元へ瞬間ワープして救援する！',
    spriteKey: 'warp_crystal',
  },
  HOLY_WATER: {
    type: 'HOLY_WATER',
    name: '浄化の聖水',
    emoji: '💧',
    desc: '毒・弱気解除＆戦闘中の強敵に聖なる大ダメージ！',
    spriteKey: 'holy_water',
  },
  SPEED_FEATHER: {
    type: 'SPEED_FEATHER',
    name: '疾風の聖羽',
    emoji: '🪽',
    desc: '30秒間 移動＆攻撃速度+35%UP！',
    spriteKey: 'speed_feather',
  },
  MIRROR_SHIELD: {
    type: 'MIRROR_SHIELD',
    name: '反射の鏡護符',
    emoji: '🪞',
    desc: '強敵戦で12秒間 被ダメージ70%軽減バリア展開！',
    spriteKey: 'mirror_shield',
  },
  EXP_TOME: {
    type: 'EXP_TOME',
    name: '叡智の古書',
    emoji: '📖',
    desc: '入手即発動！大量EXP+145獲得で一気にレベルアップ！',
    spriteKey: 'exp_tome',
  },
  STAR_BOMB: {
    type: 'STAR_BOMB',
    name: '星屑の魔導爆弾',
    emoji: '☄️',
    desc: '戦闘中の強敵へ特大の星炎爆発＆怪しい壁も破壊！',
    spriteKey: 'star_bomb',
  },
  DRAGON_ELIXIR: {
    type: 'DRAGON_ELIXIR',
    name: '竜血のエリクサー',
    emoji: '🩸',
    desc: 'HP全回復＆30秒間 竜化バースト(攻防+45%/速度UP)！',
    spriteKey: 'dragon_elixir',
  },
  CHRONO_SAND: {
    type: 'CHRONO_SAND',
    name: '時空の砂時計',
    emoji: '⏳',
    desc: '入手即発動！魔王戦力を少し押し戻し(-14%)＆全員加速！',
    spriteKey: 'chrono_sand',
  },
};

export const EQUIP_META: Record<EquipItemType, EquipMeta> = {
  HOLY_SWORD: {
    type: 'HOLY_SWORD',
    name: '聖銀の魔剣',
    emoji: '⚔️',
    desc: '魔王の闇を斬り裂く白銀の剣',
    spriteKey: 'holy_sword',
    atkBonus: 11,
    defBonus: 1,
    hpBonus: 12,
    mpBonus: 0,
    speedBonus: 0,
    bossMultBonus: 0.18,
    statText: '攻撃+11 / 対魔王+18%',
  },
  AEGIS_SHIELD: {
    type: 'AEGIS_SHIELD',
    name: '蒼穹の聖盾',
    emoji: '🛡️',
    desc: '強敵や魔王の猛攻を防ぐ聖なる盾',
    spriteKey: 'aegis_shield',
    atkBonus: 1,
    defBonus: 8,
    hpBonus: 36,
    mpBonus: 0,
    speedBonus: 0,
    bossMultBonus: 0.05,
    statText: '防御+8 / 最大HP+36',
  },
  ARCANE_RING: {
    type: 'ARCANE_RING',
    name: '賢者の魔導指輪',
    emoji: '💍',
    desc: '魔力と攻撃力を劇的に高める秘宝',
    spriteKey: 'arcane_ring',
    atkBonus: 9,
    defBonus: 2,
    hpBonus: 16,
    mpBonus: 3,
    speedBonus: 0.05,
    bossMultBonus: 0.12,
    statText: '攻撃+9 / MP+3 / 対魔王+12%',
  },
  DRAGON_ARMOR: {
    type: 'DRAGON_ARMOR',
    name: '竜鱗の重鎧',
    emoji: '🦺',
    desc: '古竜の鱗で鍛えられた不落の鎧',
    spriteKey: 'dragon_armor',
    atkBonus: 2,
    defBonus: 9,
    hpBonus: 52,
    mpBonus: 0,
    speedBonus: 0,
    bossMultBonus: 0.06,
    statText: '防御+9 / 最大HP+52',
  },
  HERO_CLOAK: {
    type: 'HERO_CLOAK',
    name: '疾風の王マント',
    emoji: '🧣',
    desc: '攻防と機動力すべてを底上げするマント',
    spriteKey: 'hero_cloak',
    atkBonus: 7,
    defBonus: 5,
    hpBonus: 26,
    mpBonus: 1,
    speedBonus: 0.15,
    bossMultBonus: 0.1,
    statText: '攻撃+7 / 防御+5 / 速度+15%',
  },
  EXCALIBUR: {
    type: 'EXCALIBUR',
    name: '伝説聖剣エクスカリバー',
    emoji: '🗡️',
    desc: '神話に謳われる至高の聖剣',
    spriteKey: 'excalibur',
    atkBonus: 16,
    defBonus: 3,
    hpBonus: 24,
    mpBonus: 1,
    speedBonus: 0.08,
    bossMultBonus: 0.28,
    statText: '攻撃+16 / 対魔王+28%!!',
  },
  DEMON_AXE: {
    type: 'DEMON_AXE',
    name: '覇王の紅蓮戦斧',
    emoji: '🪓',
    desc: '一撃で敵を粉砕する紅蓮の大戦斧',
    spriteKey: 'demon_axe',
    atkBonus: 18,
    defBonus: 0,
    hpBonus: 28,
    mpBonus: 0,
    speedBonus: 0,
    bossMultBonus: 0.2,
    statText: '攻撃+18 / 最大HP+28!!',
  },
  STAR_STAFF: {
    type: 'STAR_STAFF',
    name: '星屑の大魔導杖',
    emoji: '🔮',
    desc: '星の魔力を宿す究極の杖',
    spriteKey: 'star_staff',
    atkBonus: 14,
    defBonus: 2,
    hpBonus: 18,
    mpBonus: 5,
    speedBonus: 0.06,
    bossMultBonus: 0.22,
    statText: '攻撃+14 / MP+5 / 対魔王+22%',
  },
  MYTHRIL_MAIL: {
    type: 'MYTHRIL_MAIL',
    name: 'ミスリルの聖銀鎧',
    emoji: '🛡️',
    desc: '軽量かつ鉄壁を誇る聖銀の鎧',
    spriteKey: 'mythril_mail',
    atkBonus: 3,
    defBonus: 11,
    hpBonus: 62,
    mpBonus: 1,
    speedBonus: 0.08,
    bossMultBonus: 0.08,
    statText: '防御+11 / 最大HP+62',
  },
  BOOTS_OF_WIND: {
    type: 'BOOTS_OF_WIND',
    name: '蒼風の翼ブーツ',
    emoji: '🥾',
    desc: '風を纏い縦横無尽に駆ける聖靴',
    spriteKey: 'boots_of_wind',
    atkBonus: 6,
    defBonus: 4,
    hpBonus: 22,
    mpBonus: 0,
    speedBonus: 0.28,
    bossMultBonus: 0.1,
    statText: '速度+28% / 攻撃+6 / 防御+4',
  },
  CROWN_OF_KING: {
    type: 'CROWN_OF_KING',
    name: '古代王の黄金冠',
    emoji: '👑',
    desc: '全能力を飛躍させ恐怖を払う王冠',
    spriteKey: 'crown_of_king',
    atkBonus: 11,
    defBonus: 7,
    hpBonus: 44,
    mpBonus: 3,
    speedBonus: 0.1,
    bossMultBonus: 0.2,
    statText: '全能力大幅UP / 対魔王+20%',
  },
  PHOENIX_AMULET: {
    type: 'PHOENIX_AMULET',
    name: '不死鳥の護符',
    emoji: '🔥',
    desc: '致死ダメージを1度だけ自動復活する秘宝',
    spriteKey: 'phoenix_amulet',
    atkBonus: 5,
    defBonus: 5,
    hpBonus: 45,
    mpBonus: 1,
    speedBonus: 0,
    bossMultBonus: 0.1,
    statText: '最大HP+45 / 自動復活+1回!!',
  },
  GOD_SLAYER: {
    type: 'GOD_SLAYER',
    name: '神殺しの魔剣ラグナロク',
    emoji: '⚡',
    desc: 'レア敵が落とす究極の伝説魔剣',
    spriteKey: 'god_slayer',
    atkBonus: 26,
    defBonus: 4,
    hpBonus: 36,
    mpBonus: 2,
    speedBonus: 0.12,
    bossMultBonus: 0.38,
    statText: '攻撃+26 / 対魔王+38%!!',
  },
  AEGIS_OF_GODS: {
    type: 'AEGIS_OF_GODS',
    name: '絶対神盾オリハルコン',
    emoji: '🌟',
    desc: 'あらゆる災厄を弾き返す神代の盾',
    spriteKey: 'aegis_of_gods',
    atkBonus: 4,
    defBonus: 16,
    hpBonus: 90,
    mpBonus: 1,
    speedBonus: 0,
    bossMultBonus: 0.14,
    statText: '防御+16 / 最大HP+90!!',
  },
  SAGE_ROBE: {
    type: 'SAGE_ROBE',
    name: '星天の大賢者ローブ',
    emoji: '🌌',
    desc: '星々の魔力を纏う伝説の法衣',
    spriteKey: 'sage_robe',
    atkBonus: 16,
    defBonus: 10,
    hpBonus: 42,
    mpBonus: 6,
    speedBonus: 0.12,
    bossMultBonus: 0.24,
    statText: '攻+16 / 防+10 / MP+6!!',
  },
  LUCKY_DICE: {
    type: 'LUCKY_DICE',
    name: '運命の黄金ダイス',
    emoji: '🎲',
    desc: '奇跡の幸運を呼び込む秘宝',
    spriteKey: 'lucky_dice',
    atkBonus: 14,
    defBonus: 8,
    hpBonus: 40,
    mpBonus: 2,
    speedBonus: 0.18,
    bossMultBonus: 0.22,
    statText: '全ステ大幅UP / 速度+18%!!',
  },
  VAMPIRE_FANG: {
    type: 'VAMPIRE_FANG',
    name: '真祖の吸血牙',
    emoji: '🩸',
    desc: '攻撃するたびに体力を吸収する妖刀飾',
    spriteKey: 'vampire_fang',
    atkBonus: 20,
    defBonus: 3,
    hpBonus: 34,
    mpBonus: 0,
    speedBonus: 0.08,
    bossMultBonus: 0.18,
    statText: '攻撃+20 / 与ダメ22%HP吸収!!',
  },
  DRAGON_HEART: {
    type: 'DRAGON_HEART',
    name: '古竜の心臓',
    emoji: '❤️‍🔥',
    desc: '不死の再生力を授ける超レア秘宝',
    spriteKey: 'dragon_heart',
    atkBonus: 12,
    defBonus: 9,
    hpBonus: 110,
    mpBonus: 2,
    speedBonus: 0.05,
    bossMultBonus: 0.2,
    statText: 'HP+110 / 毎秒自動再生＆復活+1!!',
  },
  SUN_BLADE: {
    type: 'SUN_BLADE',
    name: '太陽剣ソルブレイド',
    emoji: '☀️',
    desc: '灼熱の太陽光を放ち魔王の闇を焼く神剣',
    spriteKey: 'sun_blade',
    atkBonus: 20,
    defBonus: 3,
    hpBonus: 32,
    mpBonus: 1,
    speedBonus: 0.06,
    bossMultBonus: 0.26,
    statText: '攻撃+20 / HP+32 / 対魔王+26%!!',
  },
  MOON_BOW: {
    type: 'MOON_BOW',
    name: '月光の神弓アルテミス',
    emoji: '🌙',
    desc: '銀月の矢を高速連射する伝説の神弓',
    spriteKey: 'moon_bow',
    atkBonus: 17,
    defBonus: 2,
    hpBonus: 26,
    mpBonus: 2,
    speedBonus: 0.18,
    bossMultBonus: 0.22,
    statText: '攻撃+17 / 速度+18% / 対魔王+22%!!',
  },
  FROST_ARMOR: {
    type: 'FROST_ARMOR',
    name: '氷結の聖甲冑',
    emoji: '❄️',
    desc: '永久凍土の結晶で鍛えられた鉄壁の鎧',
    spriteKey: 'frost_armor',
    atkBonus: 3,
    defBonus: 13,
    hpBonus: 78,
    mpBonus: 1,
    speedBonus: 0,
    bossMultBonus: 0.14,
    statText: '防御+13 / 最大HP+78 / 対魔王+14%',
  },
  THUNDER_SPEAR: {
    type: 'THUNDER_SPEAR',
    name: '雷神槍グングニル',
    emoji: '⚡',
    desc: '必中の雷光を纏う神代の魔槍',
    spriteKey: 'thunder_spear',
    atkBonus: 22,
    defBonus: 2,
    hpBonus: 30,
    mpBonus: 1,
    speedBonus: 0.12,
    bossMultBonus: 0.28,
    statText: '攻撃+22 / 速度+12% / 対魔王+28%!!',
  },
  CHAOS_GRIMOIRE: {
    type: 'CHAOS_GRIMOIRE',
    name: '深淵の禁書グリモワール',
    emoji: '📕',
    desc: '禁断の破壊魔術を宿す異界の魔導書',
    spriteKey: 'chaos_grimoire',
    atkBonus: 19,
    defBonus: 4,
    hpBonus: 28,
    mpBonus: 6,
    speedBonus: 0.08,
    bossMultBonus: 0.28,
    statText: '攻撃+19 / MP+6 / 対魔王+28%!!',
  },
  ANGEL_HALO: {
    type: 'ANGEL_HALO',
    name: '熾天使の聖輪',
    emoji: '😇',
    desc: '天界の再生と蘇生を授ける黄金の光輪',
    spriteKey: 'angel_halo',
    atkBonus: 6,
    defBonus: 10,
    hpBonus: 68,
    mpBonus: 3,
    speedBonus: 0.06,
    bossMultBonus: 0.18,
    statText: '防御+10 / HP+68 / 毎秒再生＆復活+1!!',
  },
  BERSERK_RING: {
    type: 'BERSERK_RING',
    name: '狂戦士の紅指輪',
    emoji: '💍',
    desc: '絶大な攻撃力とHP吸収を宿す真紅の指輪',
    spriteKey: 'berserk_ring',
    atkBonus: 24,
    defBonus: 0,
    hpBonus: 24,
    mpBonus: 0,
    speedBonus: 0.14,
    bossMultBonus: 0.24,
    statText: '攻撃+24 / 与ダメ25%HP吸収!!',
  },
  ROYAL_SCEPTER: {
    type: 'ROYAL_SCEPTER',
    name: '王家の神聖笏',
    emoji: '👑',
    desc: '歴代国王の威光が宿る究極の対魔王神器',
    spriteKey: 'royal_scepter',
    atkBonus: 16,
    defBonus: 11,
    hpBonus: 60,
    mpBonus: 4,
    speedBonus: 0.1,
    bossMultBonus: 0.34,
    statText: '全ステ大幅UP / 対魔王+34%!!',
  },
  VALKYRIE_LANCE: {
    type: 'VALKYRIE_LANCE',
    name: '戦乙女の聖槍',
    emoji: '🔱',
    desc: '天翔ける戦乙女が振るった白銀の聖槍',
    spriteKey: 'valkyrie_lance',
    atkBonus: 20,
    defBonus: 4,
    hpBonus: 36,
    mpBonus: 2,
    speedBonus: 0.14,
    bossMultBonus: 0.24,
    statText: '攻撃+20 / HP+36 / 速度+14% / 対魔王+24%!!',
  },
  ARCANE_RIFLE: {
    type: 'ARCANE_RIFLE',
    name: '雷鳴の魔導銃',
    emoji: '🔫',
    desc: '高圧雷撃弾を撃ち出す最新鋭の魔導ライフル',
    spriteKey: 'arcane_rifle',
    atkBonus: 23,
    defBonus: 1,
    hpBonus: 20,
    mpBonus: 3,
    speedBonus: 0.15,
    bossMultBonus: 0.2,
    statText: '攻撃+23 / MP+3 / 速度+15% / 対魔王+20%!!',
  },
  ASTRO_GLOBE: {
    type: 'ASTRO_GLOBE',
    name: '星詠みの天球儀',
    emoji: '🌌',
    desc: '星々の導きで魔王の居場所と弱点を照らす神器',
    spriteKey: 'astro_globe',
    atkBonus: 14,
    defBonus: 6,
    hpBonus: 34,
    mpBonus: 6,
    speedBonus: 0.08,
    bossMultBonus: 0.24,
    statText: '攻撃+14 / MP+6 / 魔王コンパス延長＆対魔王+24%!!',
  },
  PHOENIX_CLOAK: {
    type: 'PHOENIX_CLOAK',
    name: '不死鳥の羽根マント',
    emoji: '🪶',
    desc: '紅蓮の再生力を宿す伝説の不死鳥マント',
    spriteKey: 'phoenix_cloak',
    atkBonus: 5,
    defBonus: 12,
    hpBonus: 72,
    mpBonus: 2,
    speedBonus: 0.1,
    bossMultBonus: 0.16,
    statText: '防御+12 / HP+72 / 復活+1＆毎秒HP再生!!',
  },
  RUNE_GREATSHIELD: {
    type: 'RUNE_GREATSHIELD',
    name: 'ルーン刻みの大盾',
    emoji: '🔷',
    desc: '古代ルーンの結界で魔王の一撃を防ぐ重装大盾',
    spriteKey: 'rune_greatshield',
    atkBonus: 4,
    defBonus: 17,
    hpBonus: 86,
    mpBonus: 3,
    speedBonus: 0,
    bossMultBonus: 0.18,
    statText: '防御+17 / 最大HP+86 / 対魔王+18%!!',
  },
  OVERLORD_BANNER: {
    type: 'OVERLORD_BANNER',
    name: '覇王の戦旗',
    emoji: '🚩',
    desc: '掲げるだけで勇者一行の闘志を燃やす王国の軍旗',
    spriteKey: 'overlord_banner',
    atkBonus: 18,
    defBonus: 10,
    hpBonus: 58,
    mpBonus: 2,
    speedBonus: 0.12,
    bossMultBonus: 0.3,
    statText: '攻撃+18 / 防御+10 / HP+58 / 対魔王+30%!!',
  },
  ABYSS_CRYSTAL_RING: {
    type: 'ABYSS_CRYSTAL_RING',
    name: '深淵結晶の指輪',
    emoji: '💠',
    desc: '深淵魔力を吸収して己の力へ変える禁忌の指輪',
    spriteKey: 'abyss_crystal_ring',
    atkBonus: 21,
    defBonus: 3,
    hpBonus: 30,
    mpBonus: 5,
    speedBonus: 0.1,
    bossMultBonus: 0.26,
    statText: '攻撃+21 / MP+5 / 与ダメ18%吸収 / 対魔王+26%!!',
  },
};

export type LogType =
  | 'INFO'
  | 'COMBAT'
  | 'INSPECT'
  | 'SOS'
  | 'MENTAL_LOW'
  | 'OMEN'
  | 'SYSTEM';

export interface GameLog {
  id: string;
  timestamp: number;
  heroId: string;
  type: LogType;
  text: string;
}

export interface GridPos {
  x: number;
  y: number;
}

export interface EnemyEntity {
  id: string;
  name: string;
  emoji: string;
  spriteId: EnemySpriteId;
  /** 危険度ティア (0=超弱い雑魚 〜 4=親衛隊, 5=災厄級の超強敵) */
  tier: 0 | 1 | 2 | 3 | 4 | 5;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  isStrong: boolean;
  isMimic: boolean;
  /** レアお宝モンスター（逃走しやすいが倒せば超レア伝説装備確定！） */
  isRareLoot?: boolean;
  /** 災厄級の超強敵（見たら逃走推奨・撃破で超豪華報酬） */
  isCalamity?: boolean;
  attackCooldown: number;
  exposedWeakness?: boolean;
  /** 移動する敵キャラクターの位置＆徘徊データ */
  position: GridPos;
  homePos: GridPos;
  moveTarget: GridPos | null;
  moveProgress: number;
  moveCooldown: number;
  canMove: boolean;
  inCombat: boolean;
  encountered: boolean;
  /** 戦闘離脱した勇者を追撃中のターゲットID＆終了時刻 */
  pursuitHeroId?: string | null;
  pursuitUntil?: number;
}

export interface MazeEvent {
  x: number;
  y: number;
  name: string;
  type: RoomType;
  trapKind?: TrapKind;
  inspected: boolean;
  cleared: boolean;
  trapDisarmed: boolean;
  hiddenDiscovered: boolean;
  enemy: EnemyEntity | null;
}

export interface MazeData {
  width: number;
  height: number;
  tiles: Uint8Array;
  seen: Uint8Array;
  suspiciousSpotted: Uint8Array;
  scanUntil: Float32Array;
  totalWalkable: number;
  visitedCount: number;
  mappedWallsCount: number;
  events: Record<string, MazeEvent>;
  suspiciousWallHints: Record<string, string>;
  renderVersion: number;
}

export const TILE_WALL = 0;
export const TILE_FLOOR = 1;
export const TILE_SUSPICIOUS_WALL = 2;
export const TILE_HIDDEN_PASSAGE = 3;

export const SEEN_NONE = 0;
export const SEEN_MAPPED = 1;
export const SEEN_VISITED = 2;

export type AttackVfxKind =
  | 'SLASH'
  | 'FIRE'
  | 'ICE'
  | 'LIGHTNING'
  | 'ARROW'
  | 'HOLY'
  | 'DARK'
  | 'STRIKE'
  | 'HEAL';

export interface MapAttackEffect {
  id: string;
  kind: AttackVfxKind;
  fromPos: GridPos;
  toPos: GridPos;
  damage: number;
  isCrit?: boolean;
  createdAt: number;
  duration: number;
}

/** 魔王が完全臨界（最強状態）に到達した際、マップ上へ自ら降臨して勇者を襲撃する時間切れ演出 */
export interface DemonLordAssaultState {
  active: boolean;
  position: GridPos;
  targetHeroId: string;
  startedAt: number;
  durationSec: number;
  lastStrikeAt: number;
  strikeCount: number;
}

export const DEMON_LORD_MAX_OVERDRIVE_POWER = 9999;

export interface CombatVisualEvent {
  actor: 'HERO' | 'ENEMY' | 'SKILL' | 'HEAL';
  amount: number;
  label: string;
  at: number;
  vfxKind?: AttackVfxKind;
}

export interface HeroStats {
  roomsVisited: number;
  enemiesDefeated: number;
  trapsTriggered: number;
  hiddenFound: number;
  timesRescued: number;
  damageDealt: number;
}

export interface Hero {
  id: string;
  name: string;
  jobId: JobId;
  jobName: string;
  emoji: string;
  accentColor: string;
  /** ガチャ才能ランク＆二つ名（SSR超有能〜C超ポンコツの明確な格差！） */
  rarity: HeroRarity;
  talentTitle: string;
  /** 現在の進行方向（上・下・左・右の方向別グラフィック切替用） */
  facing: FacingDir;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  speed: number;
  inspectSpeed: number;
  /** 試合中の勇者レベル＆経験値（どんどんレベルアップ！） */
  level: number;
  exp: number;
  nextExp: number;
  levelUpAt: number;
  /** 不死鳥の護符・古竜の心臓による自動復活残数 */
  reviveCharges: number;
  /** 吸血牙による与ダメージ吸収率 */
  lifestealPct: number;
  /** 古竜の心臓による毎秒HP自動回復 */
  regenPerSec: number;
  /** 鬼神の秘薬による強化終了時刻 */
  powerDrinkUntil: number;
  /** 装備による対魔王特攻ボーナス累計 */
  bossMultBonus: number;
  /** 隠しパラメーター（0〜100）。通常時はUI非公開、デバッグモードのみ数値表示 */
  mental: number;
  position: GridPos;
  prevPosition: GridPos;
  moveProgress: number;
  moveTarget: GridPos | null;
  path: GridPos[];
  command: HeroCommand;
  /** 二人組・三人組などの班ID（同じID同士で一緒に探索・戦闘する） */
  squadId: string | null;
  /** 班内でのリーダーかどうか */
  isSquadLeader: boolean;
  /** 王様の全員集合（招集）で移動中かどうか */
  isRallied: boolean;
  /** 自律休憩の終了予定時刻 */
  restUntil: number;
  regroupTargetHeroId: string | null;
  assistingHeroId: string | null;
  targetCell: GridPos | null;
  aiState: HeroState;
  trait: PersonalityTrait;
  /** 消耗品（最大2枠） */
  items: ItemType[];
  /** 入手した永続パワーアップ武装アイテム一覧 */
  equips: EquipItemType[];
  isSos: boolean;
  sosReason: string | null;
  sosSince: number | null;
  trappedUntil: number;
  poisonTicks: number;
  inspectProgress: number;
  actionCooldown: number;
  aloneSeconds: number;
  speechCooldown: number;
  omenLevel: 0 | 1 | 2;
  encourageUntil: number;
  bardBuffUntil: number;
  shieldUntil: number;
  lastSpeech: string;
  lastSpeechType: LogType;
  lastSpeechAt: number;
  lastCombatVisual: CombatVisualEvent | null;
  /** 追撃してきた敵に対する「逃げる／戦う」判断の維持期限（秒） */
  pursuitDecisionUntil?: number;
  /** 戦闘離脱直後の短い接触猶予期限（秒） */
  retreatGraceUntil?: number;
  /** 性格により怪しい壁を勝手に調べる際に、すでに判定済みの壁キー */
  checkedWalls: string[];
  stats: HeroStats;
}

export interface KingSkillState {
  rallyCooldown: number;
  rallyMaxCooldown: number;
  rescueCooldown: number;
  rescueMaxCooldown: number;
  rescueCharges: number;
  rescueMaxCharges: number;
  encourageCooldown: number;
  encourageMaxCooldown: number;
}

export interface CompassHint {
  directionText: string;
  fromPos: GridPos;
  foundAt: number;
}

/** 敵遭遇時の「一大イベント」カットイン演出データ */
export interface EncounterBanner {
  id: string;
  heroId: string;
  heroName: string;
  heroJobId: JobId;
  enemyName: string;
  enemySpriteId: EnemySpriteId;
  enemyTier: 0 | 1 | 2 | 3 | 4 | 5;
  enemyHp: number;
  enemyAtk: number;
  isStrong: boolean;
  isAmbush: boolean;
  isRareLoot?: boolean;
  isCalamity?: boolean;
  until: number;
}

/** 魔王の時間経過成長イベント・カットインデータ */
export interface DemonLordEventBanner {
  id: string;
  title: string;
  desc: string;
  powerGain: number;
  until: number;
}

/** アイテム入手時の派手なパワーアップ獲得演出データ */
export interface ItemGetBanner {
  id: string;
  heroId: string;
  heroName: string;
  heroJobId: JobId;
  itemName: string;
  itemSpriteKey: string;
  isEquip: boolean;
  powerUpText: string;
  rarity: 'NORMAL' | 'RARE' | 'EPIC';
  until: number;
}

export interface BossBattleVisual {
  id: string;
  actorName: string;
  actorEmoji: string;
  isBoss: boolean;
  text: string;
  damage: number;
  isHeal?: boolean;
  isCrit?: boolean;
  vfxKind?: AttackVfxKind;
  at: number;
}

export interface BossBattleState {
  bossName: string;
  bossEmoji: string;
  bossHp: number;
  bossMaxHp: number;
  bossAtk: number;
  bossDef: number;
  bossPhase: 1 | 2 | 3;
  bossActionCooldown: number;
  chargeWarning: string | null;
  discoveredByHeroId: string | null;
  timedOut: boolean;
  ancientBlessingStacks: number;
  totalEquipsCount: number;
  visualEvents: BossBattleVisual[];
  battleElapsedSec: number;
}

export interface GameResult {
  victory: boolean;
  rank: 'S' | 'A' | 'B' | 'C';
  clearTimeSec: number;
  survivors: number;
  totalHeroes: number;
  avgHpPercent: number;
  rescueCount: number;
  explorationRate: number;
  hiddenFoundCount: number;
  mappedWallsCount: number;
  totalEquipsCount: number;
  title: string;
  titleDesc: string;
  mvpHeroId: string;
  heroBadges: Record<string, string>;
}

export type ReadinessTier = 'HOPELESS' | 'RISKY' | 'EVEN' | 'ADVANTAGE';

export interface DemonLordAssessment {
  tier: ReadinessTier;
  /** 現在のパーティ戦力 / 魔王戦力 の推定比率（1.0付近で互角） */
  ratio: number;
  /** 勇者たちの肌感覚ラベル（例: 「まだ厳しい…」「互角！」「勝機あり！」） */
  label: string;
  /** 次に取るべき行動の短いヒント */
  shortHint: string;
  lastSpokenAt: number;
  lastSpokenTier: ReadinessTier | null;
}

/** 強くなるほど人間離れしていく魔王5形態の名称 */
export const DEMON_LORD_FORM_NAMES = [
  '人型・若き魔皇',
  '半魔覚醒・黒翼魔人',
  '異形化・四腕炎獄魔獣',
  '深淵怪物・多眼闇龍神',
  '超越異形神・虚無の宇宙眼',
] as const;

export interface GameState {
  phase: GamePhase;
  mapPattern: MapPattern;
  /** 現在挑戦中の魔王城階層レベル（1, 2, 3... レベル上昇で敵もアイテム強化もインフレ！） */
  dungeonLevel: number;
  debugMode: boolean;
  elapsedSec: number;
  timeLimitSec: number;
  stage: ExploreStage;
  maze: MazeData;
  /** 迷宮内を徘徊・移動する全敵キャラクター */
  enemies: EnemyEntity[];
  startPos: GridPos;
  demonLordPos: GridPos;
  heroes: Hero[];
  selectedHeroId: string;
  formationMode: FormationMode;
  /** キャラ間の5つのセパレータ（true=仕切りxあり、false=同パーティー連結。例: 123x45x6 → [F,F,T,F,T]） */
  squadSeparators: boolean[];
  rallyActive: boolean;
  /** 全員集合の目的地指定モード（マップ上の任意位置をタップして招集可能！） */
  rallySelecting: boolean;
  /** 全員集合の指定目標座標 */
  rallyTargetPos: GridPos | null;
  regroupSelecting: boolean;
  mapOverlayOpen: boolean;
  mapAssignMode: 'NEAREST' | 'SELECTED';
  logs: GameLog[];
  globalAlert: { text: string; tone: 'INFO' | 'OMEN' | 'SOS' | 'GOLD'; until: number } | null;
  encounterBanner: EncounterBanner | null;
  itemGetBanner: ItemGetBanner | null;
  skills: KingSkillState;
  rescueCount: number;
  compassHint: CompassHint | null;
  /** 魔王コンパスHUDが画面上に表示される終了時刻（秒） */
  compassActiveUntil: number;
  /** 時間経過＆魔王イベントでどんどん上昇する魔王戦力指数（100%起点→無制限上昇！） */
  demonLordPower: number;
  /** 魔王の覚醒段階（1=静観 〜 5=終末神） */
  demonLordAwakening: number;
  /** 次の魔王イベント発生予定時刻（秒） */
  nextDemonEventAt: number;
  /** 発生中の魔王イベント通知バナー */
  demonLordEventBanner: DemonLordEventBanner | null;
  /** 現在のパーティ戦力と魔王を比較した勝算の見立て（勇者セリフと連動！） */
  bossAssessment: DemonLordAssessment;
  /** マップ上＆戦闘ステージにリアルタイム描画される武器・魔法攻撃エフェクト */
  attackEffects: MapAttackEffect[];
  /** 魔王が最強状態（臨界1000%）に達して自らマップへ襲撃・時間切れ決戦へ突入する演出状態 */
  demonLordAssault: DemonLordAssaultState | null;
  ancientBlessingStacks: number;
  bossBattle: BossBattleState | null;
  result: GameResult | null;
  midStageTriggered: boolean;
  lateStageTriggered: boolean;
  /** 試合中に遭遇・討伐した敵＆入手アイテム（図鑑登録用） */
  seenEnemySprites: EnemySpriteId[];
  foundItemKeys: string[];
  rngSeed: number;
}

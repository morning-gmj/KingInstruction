export type GamePhase = 'LOBBY' | 'LINEUP' | 'EXPLORING' | 'BOSS_BATTLE' | 'RESULT';

export type ExploreStage = 'EARLY' | 'MID' | 'LATE';

export type MapPattern = 'BALANCED' | 'MAZE';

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
  | 'demon_lord';

export type TrapKind = 'SNARE' | 'POISON' | 'TELEPORT' | 'WIND';

/** 全16職プレイアブル実装！ */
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
  | 'FORTUNE_TELLER';

export type AnyJobId = JobId;

/** 出撃前・並び順決定パートで扱うメンバー原案 */
export interface PartyMemberDraft {
  id: string;
  jobId: JobId;
  name: string;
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

export type FormationMode = 'SOLO' | 'DUOS' | 'TRIOS';

/** 消耗品アイテム（最大2枠・自動使用） */
export type ItemType =
  | 'POTION'
  | 'BOMB'
  | 'COMPASS'
  | 'SMOKE_BOMB'
  | 'ANTIDOTE'
  | 'MEGA_ELIXIR';

/** 武装パワーアップ装備アイテム（全12種！レベルが上がると強化値もインフレ強化！） */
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
  | 'PHOENIX_AMULET';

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
    name: '神速のエルメスブーツ',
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
  /** 魔王との距離に応じた危険度ティア (1=外縁 〜 4=魔王親衛隊) */
  tier: 1 | 2 | 3 | 4;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  isStrong: boolean;
  isMimic: boolean;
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

export interface CombatVisualEvent {
  actor: 'HERO' | 'ENEMY' | 'SKILL' | 'HEAL';
  amount: number;
  label: string;
  at: number;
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
  /** 不死鳥の護符による自動復活残数 */
  reviveCharges: number;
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
  enemyTier: 1 | 2 | 3 | 4;
  enemyHp: number;
  enemyAtk: number;
  isStrong: boolean;
  isAmbush: boolean;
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
  rallyActive: boolean;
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

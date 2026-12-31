import { pickDialogue, pickReadinessDialogue } from './dialogues';
import { DEFAULT_PARTY_JOBS, JOB_DEFINITIONS, pickRandomHeroName } from './jobs';
import {
  createEnemyForRoom,
  createSpecialEnemy,
  findAdjacentSuspiciousWalls,
  findNearestUnvisitedPath,
  findPathBFS,
  findPathKnownMazeBFS,
  generateMaze100,
  getDirectionLabel,
  hasLineOfSight,
  inBounds,
  isWalkableTile,
  manhattanDist,
  posKey,
  tileIdx,
} from './mapGenerator';
import {
  AttackVfxKind,
  BossBattleState,
  BossBattleVisual,
  DEMON_LORD_FORM_NAMES,
  DEMON_LORD_MAX_OVERDRIVE_POWER,
  DemonLordAssessment,
  EnemyEntity,
  EnemySpriteId,
  EQUIP_META,
  EquipItemType,
  ExploreStage,
  FacingDir,
  FormationMode,
  GameLog,
  GameResult,
  GameState,
  GridPos,
  Hero,
  HeroCommand,
  HeroRarity,
  ITEM_META,
  ItemType,
  JobId,
  LogType,
  MapPattern,
  MazeData,
  MazeEvent,
  PartyMemberDraft,
  PersonalityTrait,
  RARITY_META,
  ReadinessTier,
  SEEN_MAPPED,
  SEEN_VISITED,
  SquadId,
  TILE_HIDDEN_PASSAGE,
  TILE_SUSPICIOUS_WALL,
  TILE_WALL,
} from './types';
import { getRoyalArchiveBonus, ProgressionData } from './progression';

const TIME_LIMIT_SEC = 300;
const MAX_LOGS = 200;
const TRAITS: PersonalityTrait[] = [
  'AGGRESSIVE',
  'LOOT_LOVER',
  'DIRECTION_BLIND',
  'CAUTIOUS',
  'SHOW_OFF',
  'TEAM_PLAYER',
];

const EQUIP_POOL: EquipItemType[] = [
  'HOLY_SWORD',
  'AEGIS_SHIELD',
  'ARCANE_RING',
  'DRAGON_ARMOR',
  'HERO_CLOAK',
  'EXCALIBUR',
  'DEMON_AXE',
  'STAR_STAFF',
  'MYTHRIL_MAIL',
  'BOOTS_OF_WIND',
  'CROWN_OF_KING',
  'PHOENIX_AMULET',
  'FROST_ARMOR',
  'SUN_BLADE',
  'MOON_BOW',
  'THUNDER_SPEAR',
  'CHAOS_GRIMOIRE',
  'ANGEL_HALO',
  'BERSERK_RING',
  'ROYAL_SCEPTER',
  'GOD_SLAYER',
  'AEGIS_OF_GODS',
  'SAGE_ROBE',
  'LUCKY_DICE',
  'VAMPIRE_FANG',
  'DRAGON_HEART',
  'VALKYRIE_LANCE',
  'ARCANE_RIFLE',
  'ASTRO_GLOBE',
  'PHOENIX_CLOAK',
  'RUNE_GREATSHIELD',
  'OVERLORD_BANNER',
  'ABYSS_CRYSTAL_RING',
];

const ULTRA_RARE_EQUIPS: EquipItemType[] = [
  'GOD_SLAYER',
  'AEGIS_OF_GODS',
  'SAGE_ROBE',
  'LUCKY_DICE',
  'VAMPIRE_FANG',
  'DRAGON_HEART',
  'EXCALIBUR',
  'CROWN_OF_KING',
  'PHOENIX_AMULET',
  'SUN_BLADE',
  'THUNDER_SPEAR',
  'CHAOS_GRIMOIRE',
  'ANGEL_HALO',
  'BERSERK_RING',
  'ROYAL_SCEPTER',
  'VALKYRIE_LANCE',
  'ARCANE_RIFLE',
  'ASTRO_GLOBE',
  'PHOENIX_CLOAK',
  'RUNE_GREATSHIELD',
  'OVERLORD_BANNER',
  'ABYSS_CRYSTAL_RING',
];

const EPIC_EQUIPS = new Set<EquipItemType>(ULTRA_RARE_EQUIPS);

/** 6方向均等の放射探索ベクトル（個人行動時に360度全方位を素早く開拓できる！） */
const RADIAL_EXPLORE_DIRS: Array<{ dx: number; dy: number }> = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: -1 },
  { dx: 1, dy: 1 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 1 },
  { dx: -1, dy: -1 },
];

function computeFacingFromStep(from: GridPos, to: GridPos, fallback: FacingDir): FacingDir {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx > 0) return 'RIGHT';
    if (dx < 0) return 'LEFT';
  } else {
    if (dy < 0) return 'UP';
    if (dy > 0) return 'DOWN';
  }
  return fallback;
}

function getAwakeningFromPower(power: number, dungeonLevel = 1): number {
  const lvFloor = dungeonLevel >= 9 ? 3 : dungeonLevel >= 6 ? 2 : 1;
  let stage = 1;
  if (power >= 260) stage = 5;
  else if (power >= 205) stage = 4;
  else if (power >= 165) stage = 3;
  else if (power >= 130) stage = 2;
  return Math.max(lvFloor, stage);
}

/** プリセット（単独 / 1+5 / 2人×3 / 3人×2）に対応する5つのセパレータ配列 */
export function presetToSeparators(mode: FormationMode): boolean[] {
  if (mode === 'SOLO') return [true, true, true, true, true];
  if (mode === 'ONE_FIVE') return [true, false, false, false, false];
  if (mode === 'DUOS') return [false, true, false, true, false];
  if (mode === 'TRIOS') return [false, false, true, false, false];
  return [true, true, true, true, true];
}

/** セパレータ配列から一致するプリセットを自動判定（完全連動！） */
export function detectFormationPreset(seps: boolean[]): FormationMode {
  const norm = [0, 1, 2, 3, 4].map((i) => Boolean(seps[i]));
  const eq = (target: boolean[]) => norm.every((v, i) => v === target[i]);
  if (eq([true, true, true, true, true])) return 'SOLO';
  if (eq([true, false, false, false, false])) return 'ONE_FIVE';
  if (eq([false, true, false, true, false])) return 'DUOS';
  if (eq([false, false, true, false, false])) return 'TRIOS';
  return 'CUSTOM';
}

/**
 * 5つのセパレータ配列を各勇者の所属班(SquadId)に変換！
 * 例: 123x45x6 ([false, false, true, false, true]) -> ['A','A','A','B','B', null]
 * 例: 1x2x3x4x5x6 ([true, true, true, true, true]) -> [null, null, null, null, null, null]
 */
export function separatorsToSquadIds(seps: boolean[], count = 6): SquadId[] {
  const groups: number[][] = [[]];
  for (let i = 0; i < count; i++) {
    groups[groups.length - 1].push(i);
    if (i < count - 1 && seps[i]) {
      groups.push([]);
    }
  }
  const labels: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];
  let labelIdx = 0;
  const result: SquadId[] = new Array(count).fill(null);
  for (const grp of groups) {
    if (grp.length <= 1) {
      grp.forEach((idx) => {
        result[idx] = null;
      });
    } else {
      const sq = labels[labelIdx++] ?? 'C';
      grp.forEach((idx) => {
        result[idx] = sq;
      });
    }
  }
  return result;
}

/** セパレータ配列をわかりやすい日本語編成表記に変換（例: "3人 + 2人 + 1人"） */
export function describeSeparators(seps: boolean[], count = 6): string {
  const sizes: number[] = [];
  let cur = 1;
  for (let i = 0; i < count - 1; i++) {
    if (seps[i]) {
      sizes.push(cur);
      cur = 1;
    } else {
      cur += 1;
    }
  }
  sizes.push(cur);
  if (sizes.every((s) => s === 1)) return '全員単独 (1×6)';
  return sizes.map((s) => (s === 1 ? '1人(単独)' : `${s}人組`)).join(' ＋ ');
}

function recordSeenEnemy(state: GameState, spriteId: EnemySpriteId): void {
  if (!state.seenEnemySprites.includes(spriteId)) {
    state.seenEnemySprites.push(spriteId);
  }
}

function recordFoundItem(state: GameState, spriteKey: string): void {
  if (!state.foundItemKeys.includes(spriteKey)) {
    state.foundItemKeys.push(spriteKey);
  }
}

/** 職業ごとの武器・魔法攻撃エフェクト種別を決定 */
export function resolveHeroVfxKind(jobId: JobId, isSkill = false): AttackVfxKind {
  switch (jobId) {
    case 'MAGE':
    case 'ALCHEMIST':
    case 'DRAGOON':
      return 'FIRE';
    case 'SAGE':
      return isSkill ? 'LIGHTNING' : 'ICE';
    case 'CHRONOMANCER':
      return isSkill ? 'ICE' : 'LIGHTNING';
    case 'ENGINEER':
      return 'LIGHTNING';
    case 'GUNNER':
      return isSkill ? 'LIGHTNING' : 'ARROW';
    case 'HUNTER':
    case 'NINJA':
      return 'ARROW';
    case 'PALADIN':
    case 'PRIEST':
    case 'SUMMONER':
    case 'VALKYRIE':
    case 'ASTROLOGER':
    case 'FORTUNE_TELLER':
      return 'HOLY';
    case 'HERO':
      return isSkill ? 'HOLY' : 'SLASH';
    case 'RUNE_KNIGHT':
      return isSkill ? 'LIGHTNING' : 'SLASH';
    case 'DARK_KNIGHT':
    case 'NECROMANCER':
      return 'DARK';
    case 'WARRIOR':
    case 'MARTIAL_ARTIST':
    case 'BEASTMASTER':
    case 'JESTER':
    case 'MERCHANT':
      return 'STRIKE';
    case 'KNIGHT':
    case 'THIEF':
    case 'SAMURAI':
    case 'DANCER':
    case 'SCHOLAR':
    case 'BARD':
    default:
      return 'SLASH';
  }
}

/** 敵モンスターごとの攻撃エフェクト種別を決定 */
export function resolveEnemyVfxKind(spriteId: EnemySpriteId): AttackVfxKind {
  if (
    spriteId === 'ifrit' ||
    spriteId === 'magma_salamander' ||
    spriteId === 'dragon' ||
    spriteId === 'phoenix' ||
    spriteId === 'chaos_golem'
  ) {
    return 'FIRE';
  }
  if (spriteId === 'frost_slime' || spriteId === 'leviathan' || spriteId === 'crystal_golem') {
    return 'ICE';
  }
  if (spriteId === 'storm_griffin' || spriteId === 'clockwork_knight') {
    return 'LIGHTNING';
  }
  if (spriteId === 'bone_archer' || spriteId === 'harpy' || spriteId === 'wyvern') {
    return 'ARROW';
  }
  if (
    spriteId === 'dark_knight' ||
    spriteId === 'valkyrie_dark' ||
    spriteId === 'reaper' ||
    spriteId === 'dullahan' ||
    spriteId === 'skeleton' ||
    spriteId === 'lizardman'
  ) {
    return 'SLASH';
  }
  if (
    spriteId === 'lich' ||
    spriteId === 'vampire' ||
    spriteId === 'mage_lord' ||
    spriteId === 'necro_dragon' ||
    spriteId === 'void_monarch' ||
    spriteId === 'star_eater' ||
    spriteId === 'abyss_wyrm' ||
    spriteId === 'death_emperor' ||
    spriteId === 'fallen_angel' ||
    spriteId === 'demon_lord' ||
    spriteId === 'banshee' ||
    spriteId === 'ghost' ||
    spriteId === 'succubus'
  ) {
    return 'DARK';
  }
  return 'STRIKE';
}

function pushAttackEffect(
  state: GameState,
  kind: AttackVfxKind,
  fromPos: GridPos,
  toPos: GridPos,
  damage: number,
  isCrit = false
): void {
  state.attackEffects.push({
    id: makeLogId(),
    kind,
    fromPos: { ...fromPos },
    toPos: { ...toPos },
    damage,
    isCrit,
    createdAt: state.elapsedSec,
    duration: kind === 'ARROW' ? 0.52 : 0.68,
  });
  if (state.attackEffects.length > 26) {
    state.attackEffects.splice(0, state.attackEffects.length - 26);
  }
}

/**
 * 魔王の現在ステータスを計算（評価関数と実戦の両方で完全一致させる）
 * 最終形態（第V形態・戦力260%超過）突入後は暴走補正がかかり、放置するほど討伐不能へ急加速！
 */
function computeDemonLordCombatStats(
  mapPattern: MapPattern,
  dungeonLevel: number,
  demonLordPower: number
): { bossMaxHp: number; bossAtk: number; bossDef: number } {
  const isNormal = mapPattern === 'NORMAL';
  const lvCurve = Math.pow((Math.max(1, dungeonLevel) - 1) / 9, 1.35);
  const lvScale = isNormal ? 0.6 + 2.6 * lvCurve : 0.92 + 4.88 * lvCurve;
  const powerScale = Math.max(1.0, demonLordPower / 100);
  const finalExcess = Math.max(0, powerScale - 2.6);
  const finalHpSurge = finalExcess > 0 ? 1 + finalExcess * 0.18 : 1.0;
  const finalStatSurge = finalExcess > 0 ? 1 + finalExcess * 0.38 : 1.0;

  const bossMaxHp = Math.round((isNormal ? 1760 : 2100) * lvScale * powerScale * finalHpSurge);
  const bossAtk = Math.round(
    (isNormal ? 36 + 32 * lvCurve : 52 + 58 * lvCurve) *
      lvScale *
      Math.pow(powerScale, isNormal ? 0.56 : 0.66) *
      finalStatSurge
  );
  const bossDef = Math.round(
    (isNormal ? 7 + 19 * lvCurve : 12 + 34 * lvCurve) *
      Math.pow(powerScale, 0.38) *
      finalStatSurge
  );
  return { bossMaxHp, bossAtk, bossDef };
}

/**
 * 現在のパーティ戦力（Lv・武装・生存数・職業相性・加護）と現在の魔王の強さを比較し、
 * 「今のままで魔王に勝てそうか？」をリアルタイム評価する！
 */
export function evaluatePartyVsDemonLord(state: {
  heroes: Hero[];
  mapPattern: MapPattern;
  dungeonLevel: number;
  demonLordPower: number;
  ancientBlessingStacks: number;
  bossAssessment?: DemonLordAssessment;
}): DemonLordAssessment {
  const alive = state.heroes.filter((h) => h.hp > 0);
  const { bossMaxHp, bossAtk, bossDef } = computeDemonLordCombatStats(
    state.mapPattern,
    state.dungeonLevel,
    state.demonLordPower
  );

  const blessingMult = 1 + state.ancientBlessingStacks * 0.1;
  let partyDps = 0;
  let partyEhp = 0;

  for (const h of alive) {
    const jobBossBonus =
      h.jobId === 'HERO'
        ? 1.45
        : h.jobId === 'VALKYRIE'
        ? 1.28
        : h.jobId === 'PALADIN' || h.jobId === 'RUNE_KNIGHT'
        ? 1.25
        : h.jobId === 'SAMURAI' || h.jobId === 'DRAGOON' || h.jobId === 'DARK_KNIGHT' || h.jobId === 'GUNNER'
        ? 1.22
        : h.jobId === 'MAGE' || h.jobId === 'SUMMONER' || h.jobId === 'NECROMANCER' || h.jobId === 'CHRONOMANCER' || h.jobId === 'ASTROLOGER'
        ? 1.18
        : 1.0;
    const rawHit = Math.max(6, h.atk * (1 + h.bossMultBonus) * jobBossBonus * blessingMult - bossDef * 0.48);
    partyDps += rawHit * (h.speed / 1.75);
    const dmgReduction = Math.max(0.45, 1 - h.def / (h.def + 65));
    const sustainBonus =
      1 +
      h.reviveCharges * 0.45 +
      h.lifestealPct * 0.7 +
      (h.jobId === 'PRIEST' || h.jobId === 'PALADIN' ? 0.35 : 0);
    partyEhp += (h.hp * 0.55 + h.maxHp * 0.45) / dmgReduction * sustainBonus;
  }

  const bossDps = Math.max(14, bossAtk * 0.82 * Math.min(2.2, 1 + alive.length * 0.18)) / 2.2;
  const timeToKillBoss = bossMaxHp / Math.max(8, partyDps);
  const timePartySurvives = partyEhp / Math.max(8, bossDps);
  const ratio = Number((timePartySurvives / Math.max(1, timeToKillBoss)).toFixed(2));

  let tier: ReadinessTier = 'HOPELESS';
  let label = state.demonLordPower >= 300 ? '最終形態暴走・討伐絶望的！' : 'まだ歯が立たない…';
  let shortHint =
    state.demonLordPower >= 300
      ? '魔王が暴走加速中！今すぐ突入しないと手遅れ！'
      : '宝箱＆Lv上げで戦力強化必須！';
  if (ratio >= 1.22) {
    tier = 'ADVANTAGE';
    label = '勝機あり！討伐圏内';
    shortHint = '今の武装＆Lvなら魔王を倒せる！';
  } else if (ratio >= 0.9) {
    tier = 'EVEN';
    label = '互角の勝負！';
    shortHint = 'いい勝負が可能！もう一押しで盤石';
  } else if (ratio >= 0.6) {
    tier = 'RISKY';
    label = '苦戦必至・あと一歩';
    shortHint = 'あと少し装備かLv上げすれば勝機！';
  }

  return {
    tier,
    ratio,
    label,
    shortHint,
    lastSpokenAt: state.bossAssessment?.lastSpokenAt ?? -99,
    lastSpokenTier: state.bossAssessment?.lastSpokenTier ?? null,
  };
}

/** 勇者のセリフで「今の強さで魔王に勝てそうか？」を自然に王様へ報告する！ */
function maybeEmitReadinessComment(
  state: GameState,
  preferredHero?: Hero,
  forceIfTierChanged = true
): void {
  const prevTier = state.bossAssessment.lastSpokenTier;
  const next = evaluatePartyVsDemonLord(state);
  const tierChanged = prevTier !== null && prevTier !== next.tier;
  const periodicReady = state.elapsedSec - next.lastSpokenAt >= 26 && state.elapsedSec >= 12;

  if ((forceIfTierChanged && tierChanged) || periodicReady) {
    const alive = state.heroes.filter((h) => h.hp > 0);
    const speaker =
      (preferredHero && preferredHero.hp > 0 ? preferredHero : null) ??
      alive.find((h) => h.id === state.selectedHeroId) ??
      alive.find(
        (h) =>
          h.jobId === 'SAGE' ||
          h.jobId === 'FORTUNE_TELLER' ||
          h.jobId === 'SCHOLAR' ||
          h.jobId === 'ENGINEER'
      ) ??
      alive[0];

    if (speaker) {
      const line = pickReadinessDialogue(speaker.jobId, next.tier, state.demonLordAwakening);
      const logType: LogType =
        next.tier === 'HOPELESS'
          ? 'OMEN'
          : next.tier === 'ADVANTAGE'
          ? 'INSPECT'
          : 'INFO';
      addLog(state, speaker.id, logType, line);
      speaker.speechCooldown = 7;
      next.lastSpokenAt = state.elapsedSec;
      next.lastSpokenTier = next.tier;
    }
  }
  state.bossAssessment = next;
}

/** 試合中の勇者EXP獲得＆レベルアップ処理（魔王が強くなってもLv上げで追いついて勝てる伸び率！） */
function gainHeroExp(state: GameState, hero: Hero, amount: number): void {
  if (hero.hp <= 0 || amount <= 0) return;
  hero.exp += amount;
  let leveled = false;
  while (hero.exp >= hero.nextExp) {
    hero.exp -= hero.nextExp;
    hero.level += 1;
    hero.nextExp = Math.round(80 + hero.level * 44);
    const hpGain = 15 + Math.floor((state.dungeonLevel - 1) * 2.5);
    const atkGain = 3 + Math.floor((state.dungeonLevel - 1) * 0.65);
    const defGain = 2 + Math.floor((state.dungeonLevel - 1) * 0.35);
    hero.maxHp += hpGain;
    hero.hp = Math.min(hero.maxHp, hero.hp + hpGain + 14);
    hero.atk += atkGain;
    hero.def += defGain;
    // Lvが上がるほど魔王への対応力（熟練特攻）も成長！
    if (hero.level % 2 === 1) {
      hero.bossMultBonus = Number((hero.bossMultBonus + 0.06).toFixed(2));
    }
    if (hero.level % 3 === 0) {
      hero.maxMp += 1;
      hero.mp = Math.min(hero.maxMp, hero.mp + 1);
    }
    hero.mental = clamp(hero.mental + 10, 0, 100);
    hero.levelUpAt = state.elapsedSec;
    leveled = true;
  }
  if (leveled) {
    addLog(
      state,
      hero.id,
      'INSPECT',
      `⬆️ LEVEL UP!! Lv.${hero.level}に成長！（ATK:${hero.atk} / DEF:${hero.def} / HP:${hero.maxHp}）`
    );
    maybeEmitReadinessComment(state, hero, true);
  }
}

/** 致死ダメージ時の「不死鳥の護符」自動復活チェック */
function checkPhoenixRevive(state: GameState, hero: Hero): boolean {
  if (hero.hp <= 0 && hero.reviveCharges > 0) {
    hero.reviveCharges -= 1;
    hero.hp = Math.max(1, Math.round(hero.maxHp * 0.48));
    hero.poisonTicks = 0;
    hero.mental = clamp(hero.mental + 30, 0, 100);
    hero.shieldUntil = state.elapsedSec + 4;
    addLog(state, hero.id, 'INSPECT', `🔥 不死鳥の護符が発動！${hero.name}が炎の中から自動復活した！！`);
    setAlert(state, `🔥 奇跡！${hero.name}が不死鳥の護符で復活！`, 'GOLD', 4.5);
    return true;
  }
  return false;
}

let logSeq = 1;
function makeLogId(): string {
  logSeq += 1;
  return `log_${Date.now()}_${logSeq}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function samePos(a: GridPos, b: GridPos): boolean {
  return a.x === b.x && a.y === b.y;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getWalkableNeighbors(maze: MazeData, pos: GridPos): GridPos[] {
  const dirs = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];
  const res: GridPos[] = [];
  for (const d of dirs) {
    const nx = pos.x + d.x;
    const ny = pos.y + d.y;
    if (inBounds(nx, ny, maze.width) && isWalkableTile(maze.tiles[tileIdx(nx, ny, maze.width)])) {
      res.push({ x: nx, y: ny });
    }
  }
  return res;
}

function addLog(
  state: GameState,
  heroId: string,
  type: LogType,
  text: string,
  updateHeroSpeech = true
): void {
  const entry: GameLog = {
    id: makeLogId(),
    timestamp: state.elapsedSec,
    heroId,
    type,
    text,
  };
  state.logs.push(entry);
  if (state.logs.length > MAX_LOGS) {
    state.logs.splice(0, state.logs.length - MAX_LOGS);
  }
  if (updateHeroSpeech && heroId !== 'SYSTEM') {
    const hero = state.heroes.find((h) => h.id === heroId);
    if (hero) {
      hero.lastSpeech = text;
      hero.lastSpeechType = type;
      hero.lastSpeechAt = state.elapsedSec;
    }
  }
}

const ALERT_PRIORITY: Record<'INFO' | 'OMEN' | 'SOS' | 'GOLD', number> = {
  INFO: 1,
  GOLD: 2,
  OMEN: 3,
  SOS: 4,
};

function setAlert(
  state: GameState,
  text: string,
  tone: 'INFO' | 'OMEN' | 'SOS' | 'GOLD',
  duration = 4.5
): void {
  // 重要度の高いアラート（SOS > 魔王瘴気 > 金 > 通常）が表示中のときは低い通知で上書きしない！
  if (
    state.globalAlert &&
    state.globalAlert.until > state.elapsedSec &&
    ALERT_PRIORITY[tone] < ALERT_PRIORITY[state.globalAlert.tone]
  ) {
    return;
  }
  state.globalAlert = { text, tone, until: state.elapsedSec + duration };
}

function getEventAt(maze: MazeData, pos: GridPos): MazeEvent | undefined {
  return maze.events[posKey(pos.x, pos.y)];
}

/** キャラクターの性格・職業に応じた「怪しい壁を勝手に調べる確率」 */
function getAutoInspectProbability(hero: Hero): number {
  let prob = 0.55;
  if (hero.trait === 'LOOT_LOVER') prob = 0.95;
  else if (hero.trait === 'SHOW_OFF' || hero.trait === 'TEAM_PLAYER') prob = 0.7;
  else if (hero.trait === 'DIRECTION_BLIND') prob = 0.52;
  else if (hero.trait === 'CAUTIOUS') prob = 0.45;
  else if (hero.trait === 'AGGRESSIVE') prob = 0.35;

  if (hero.jobId === 'SCHOLAR' || hero.jobId === 'THIEF' || hero.jobId === 'SAGE') {
    prob = Math.max(prob, 0.9);
  }
  return prob;
}

/** 調べるのが得意か苦手かの実効速度（苦手なキャラは時間がかかる！） */
function getEffectiveInspectSpeed(hero: Hero): number {
  let speed = hero.inspectSpeed;
  if (hero.trait === 'AGGRESSIVE' || hero.trait === 'DIRECTION_BLIND') {
    speed *= 0.78;
  } else if (hero.trait === 'LOOT_LOVER') {
    speed *= 1.15;
  }
  return speed;
}

/**
 * 勇者の位置から「壁までの視線範囲（Line of Sight）」だけをマップに描き込む。
 * 壁の先（裏側）にある通路・部屋・敵・宝箱は一切マップに反映しない！
 */
function getEffectiveSquadSize(state: GameState, hero: Hero): number {
  if (!hero.squadId) return 1;
  return Math.max(1, state.heroes.filter((h) => h.hp > 0 && h.squadId === hero.squadId).length);
}

function recalculateSquadLeaders(heroes: Hero[]): void {
  const leaderFound = new Set<string>();
  heroes.forEach((h) => {
    if (!h.squadId) {
      h.isSquadLeader = true;
      return;
    }
    if (h.hp > 0 && !leaderFound.has(h.squadId)) {
      h.isSquadLeader = true;
      leaderFound.add(h.squadId);
    } else {
      h.isSquadLeader = false;
    }
  });
}

function revealAroundHero(state: GameState, hero: Hero): void {
  const { maze } = state;
  const size = maze.width;
  // 単独行動（1人班含む）は周囲への集中力が増し視界+1マス！（個人探索優位のジレンマ）
  const soloVisionBonus = getEffectiveSquadSize(state, hero) === 1 ? 1 : 0;
  const baseRadius =
    hero.jobId === 'HUNTER'
      ? 6
      : hero.jobId === 'THIEF' ||
        hero.jobId === 'SCHOLAR' ||
        hero.jobId === 'SAGE' ||
        hero.jobId === 'NINJA' ||
        hero.jobId === 'ENGINEER'
      ? 5
      : 4;
  const radius = baseRadius + soloVisionBonus;
  let changed = false;

  const currIdx = tileIdx(hero.position.x, hero.position.y, size);
  if (maze.seen[currIdx] !== SEEN_VISITED) {
    maze.seen[currIdx] = SEEN_VISITED;
    maze.visitedCount += 1;
    hero.stats.roomsVisited += 1;
    gainHeroExp(state, hero, 3);
    changed = true;
  }

  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius + 1) continue;
      const nx = hero.position.x + dx;
      const ny = hero.position.y + dy;
      if (!inBounds(nx, ny, size)) continue;
      if (!hasLineOfSight(maze.tiles, size, hero.position, { x: nx, y: ny })) continue;

      const idx = tileIdx(nx, ny, size);
      const t = maze.tiles[idx];

      if (maze.seen[idx] === 0) {
        maze.seen[idx] = SEEN_MAPPED;
        if (t === TILE_WALL || t === TILE_SUSPICIOUS_WALL) {
          maze.mappedWallsCount += 1;
        }
        changed = true;
      }

      if (t === TILE_SUSPICIOUS_WALL && maze.suspiciousSpotted[idx] === 0) {
        const dist = Math.abs(dx) + Math.abs(dy);
        const autoSpot =
          hero.jobId === 'SCHOLAR' ||
          hero.jobId === 'THIEF' ||
          hero.trait === 'LOOT_LOVER' ||
          hero.encourageUntil > state.elapsedSec ||
          maze.scanUntil[idx] > state.elapsedSec;
        if (dist <= 2 && (autoSpot || (dist === 1 && Math.random() < 0.6))) {
          maze.suspiciousSpotted[idx] = 1;
          changed = true;
          const hint = maze.suspiciousWallHints[posKey(nx, ny)] ?? 'この壁、なんだか怪しいぞ…！';
          addLog(state, hero.id, 'INSPECT', `👀 怪しい壁を発見！${hint}`);
        }
      }
    }
  }

  if (changed) maze.renderVersion += 1;
}

/** 指定座標がいずれかの生存勇者の視界（壁に遮られない Line of Sight）に入っているか */
export function isPositionInAnyHeroSight(state: GameState, pos: GridPos): boolean {
  const { maze } = state;
  for (const h of state.heroes) {
    if (h.hp <= 0) continue;
    const radius =
      h.jobId === 'HUNTER'
        ? 6
        : h.jobId === 'THIEF' ||
          h.jobId === 'SCHOLAR' ||
          h.jobId === 'SAGE' ||
          h.jobId === 'NINJA'
        ? 5
        : 4;
    const dx = pos.x - h.position.x;
    const dy = pos.y - h.position.y;
    if (dx * dx + dy * dy <= radius * radius + 1) {
      if (hasLineOfSight(maze.tiles, maze.width, h.position, pos)) {
        return true;
      }
    }
  }
  return false;
}

function applyFormationToHeroes(heroes: Hero[], mode: FormationMode): void {
  if (mode === 'CUSTOM') {
    recalculateSquadLeaders(heroes);
    return;
  }
  if (mode === 'SOLO') {
    heroes.forEach((h) => {
      h.squadId = null;
      h.isSquadLeader = true;
    });
    return;
  }
  if (mode === 'ONE_FIVE') {
    // 1人(先頭斥候) ＋ 5人(安全本隊A班)！
    heroes.forEach((h, idx) => {
      h.squadId = idx === 0 ? null : 'A';
    });
    recalculateSquadLeaders(heroes);
    return;
  }
  const groupSize = mode === 'DUOS' ? 2 : 3;
  const squadNames: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];
  heroes.forEach((h, idx) => {
    const g = Math.floor(idx / groupSize);
    h.squadId = squadNames[g] ?? 'A';
  });
  recalculateSquadLeaders(heroes);
}

export function describeSquadComposition(
  members: Array<{ squadId: string | null; hp?: number }>
): string {
  const alive = members.filter((m) => m.hp === undefined || m.hp > 0);
  const solo = alive.filter((m) => !m.squadId).length;
  const counts: Record<string, number> = {};
  alive.forEach((m) => {
    if (m.squadId) counts[m.squadId] = (counts[m.squadId] ?? 0) + 1;
  });
  const parts: string[] = [];
  if (solo > 0) parts.push(`単独×${solo}`);
  (['A', 'B', 'C'] as const).forEach((sq) => {
    if (counts[sq]) parts.push(`${sq}班×${counts[sq]}`);
  });
  return parts.join(' / ') || '単独';
}

function getSquadLeader(state: GameState, hero: Hero): Hero | null {
  if (!hero.squadId) return null;
  const members = state.heroes.filter((h) => h.hp > 0 && h.squadId === hero.squadId);
  if (members.length <= 1) return null;
  return members.find((m) => m.isSquadLeader) ?? members[0];
}

function createHero(
  jobId: JobId,
  index: number,
  startPos: GridPos,
  usedNames: Set<string>,
  archiveBonus: { hpBonus: number; atkBonus: number; defBonus: number } = {
    hpBonus: 0,
    atkBonus: 0,
    defBonus: 0,
  },
  overrideName?: string,
  rarity: HeroRarity = 'R',
  talentTitle = '一人前'
): Hero {
  const def = JOB_DEFINITIONS[jobId];
  const rMeta = RARITY_META[rarity];
  const candidateName =
    overrideName && overrideName.trim().length > 0
      ? overrideName.trim()
      : pickRandomHeroName(usedNames);
  usedNames.add(candidateName);

  const trait =
    rarity === 'C' && Math.random() < 0.55
      ? 'DIRECTION_BLIND'
      : TRAITS[Math.floor(Math.random() * TRAITS.length)];
  const initialSpeech =
    rarity === 'C'
      ? 'えへへ、僕に任せといて！（※超ポンコツ）……あれ、武器どっち向きだっけ？'
      : rarity === 'SSR'
      ? `王様、この【${talentTitle}】${candidateName}にお任せを！一瞬で片付けます！`
      : pickDialogue(jobId, 'EXPLORE');

  // 並び順（1番手＝先鋒、後ろ＝後衛）に応じた初期隊列位置＆先鋒ボーナス！
  const spawnOffsets: GridPos[] = [
    { x: 0, y: -2 },
    { x: 2, y: 0 },
    { x: -2, y: 0 },
    { x: 0, y: 2 },
    { x: -1, y: -1 },
    { x: 1, y: 1 },
  ];
  const initialFacings: FacingDir[] = ['UP', 'RIGHT', 'LEFT', 'DOWN', 'UP', 'DOWN'];
  const off = spawnOffsets[index % spawnOffsets.length];
  const spawnPos = { x: startPos.x + off.x, y: startPos.y + off.y };
  const baseMaxHp = Math.round((def.maxHp + archiveBonus.hpBonus) * rMeta.statMult);
  const baseAtk = Math.max(6, Math.round((def.atk + archiveBonus.atkBonus) * rMeta.statMult));
  const baseDef = Math.max(2, Math.round((def.def + archiveBonus.defBonus) * rMeta.statMult));
  const isVanguardLeader = index === 0;

  return {
    id: `hero_${index}`,
    name: candidateName,
    jobId,
    jobName: def.name,
    emoji: def.emoji,
    accentColor: def.accentColor,
    rarity,
    talentTitle,
    facing: initialFacings[index % initialFacings.length],
    hp: baseMaxHp,
    maxHp: baseMaxHp,
    mp: Math.max(1, Math.round(def.maxMp * (rarity === 'SSR' ? 1.3 : rarity === 'C' ? 0.75 : 1))),
    maxMp: Math.max(1, Math.round(def.maxMp * (rarity === 'SSR' ? 1.3 : rarity === 'C' ? 0.75 : 1))),
    atk: baseAtk,
    def: baseDef,
    speed: Number((def.speed * rMeta.speedMult + (isVanguardLeader ? 0.05 : 0)).toFixed(2)),
    inspectSpeed: Number((def.inspectSpeed * rMeta.inspectMult).toFixed(2)),
    level: 1,
    exp: 0,
    nextExp: 55,
    levelUpAt: -10,
    reviveCharges: 0,
    lifestealPct: jobId === 'DARK_KNIGHT' ? 0.25 : 0,
    regenPerSec: 0,
    powerDrinkUntil: 0,
    bossMultBonus: (rarity === 'SSR' ? 0.15 : 0) + (jobId === 'PALADIN' ? 0.15 : 0),
    mental: clamp(
      (isVanguardLeader ? 94 : 84) + (rarity === 'SSR' ? 10 : rarity === 'C' ? -18 : 0),
      45,
      100
    ),
    position: { ...spawnPos },
    prevPosition: { ...spawnPos },
    moveProgress: 0,
    moveTarget: null,
    path: [],
    command: 'EXPLORE',
    squadId: null,
    isSquadLeader: true,
    isRallied: false,
    restUntil: 0,
    regroupTargetHeroId: null,
    assistingHeroId: null,
    targetCell: null,
    aiState: 'EXPLORING',
    trait,
    items: index === 0 ? ['POTION'] : [],
    equips: [],
    isSos: false,
    sosReason: null,
    sosSince: null,
    trappedUntil: 0,
    poisonTicks: 0,
    inspectProgress: 0,
    actionCooldown: 0.3 + index * 0.2,
    aloneSeconds: 0,
    speechCooldown: 2 + index * 0.9,
    omenLevel: 0,
    encourageUntil: 0,
    bardBuffUntil: 0,
    shieldUntil: 0,
    lastSpeech: initialSpeech,
    lastSpeechType: 'INFO',
    lastSpeechAt: 0,
    lastCombatVisual: null,
    checkedWalls: [],
    stats: {
      roomsVisited: 1,
      enemiesDefeated: 0,
      trapsTriggered: 0,
      hiddenFound: 0,
      timesRescued: 0,
      damageDealt: 0,
    },
  };
}

export function createLobbyState(
  mapPattern: MapPattern = 'NORMAL',
  debugMode = false,
  partyJobs: JobId[] = DEFAULT_PARTY_JOBS,
  formationMode: FormationMode = 'SOLO',
  dungeonLevel = 1,
  progression?: ProgressionData,
  partyDraft?: PartyMemberDraft[],
  squadSeparators?: boolean[]
): GameState {
  const clampedLv = Math.min(10, Math.max(1, dungeonLevel));
  const { maze, enemies, startPos, demonLordPos } = generateMaze100(mapPattern, clampedLv);
  const usedNames = new Set<string>();
  const archiveBonus = progression
    ? getRoyalArchiveBonus(progression)
    : { hpBonus: 0, atkBonus: 0, defBonus: 0 };
  const resolvedSeps =
    squadSeparators && squadSeparators.length === 5
      ? [...squadSeparators]
      : presetToSeparators(formationMode);
  const resolvedFormation = detectFormationPreset(resolvedSeps);
  const squadIdsFromSeps = separatorsToSquadIds(resolvedSeps, 6);

  const sourceList: Array<{
    jobId: JobId;
    name?: string;
    rarity: HeroRarity;
    talentTitle: string;
    squadId: SquadId;
  }> =
    partyDraft && partyDraft.length > 0
      ? partyDraft.slice(0, 6).map((d, idx) => ({
          jobId: d.jobId,
          name: d.name,
          rarity: d.rarity,
          talentTitle: d.talentTitle,
          squadId: squadIdsFromSeps[idx] ?? null,
        }))
      : partyJobs.slice(0, 6).map((jobId, idx) => ({
          jobId,
          rarity: 'R' as HeroRarity,
          talentTitle: '一人前',
          squadId: squadIdsFromSeps[idx] ?? null,
        }));
  const heroes = sourceList.map((entry, idx) => {
    const h = createHero(
      entry.jobId,
      idx,
      startPos,
      usedNames,
      archiveBonus,
      entry.name,
      entry.rarity,
      entry.talentTitle
    );
    h.squadId = entry.squadId;
    return h;
  });
  recalculateSquadLeaders(heroes);

  return {
    phase: 'LOBBY',
    mapPattern,
    dungeonLevel: clampedLv,
    debugMode,
    elapsedSec: 0,
    timeLimitSec: TIME_LIMIT_SEC,
    stage: 'EARLY',
    maze,
    enemies,
    startPos,
    demonLordPos,
    heroes,
    selectedHeroId: heroes[0]?.id ?? 'hero_0',
    formationMode: resolvedFormation,
    squadSeparators: resolvedSeps,
    rallyActive: false,
    rallySelecting: false,
    rallyTargetPos: null,
    regroupSelecting: false,
    mapOverlayOpen: false,
    mapAssignMode: 'NEAREST',
    logs: [],
    globalAlert: null,
    encounterBanner: null,
    itemGetBanner: null,
    skills: {
      rallyCooldown: 0,
      rallyMaxCooldown: 20,
      rescueCooldown: 0,
      rescueMaxCooldown: 15,
      rescueCharges:
        mapPattern === 'NORMAL'
          ? clampedLv <= 3
            ? 6
            : clampedLv <= 7
            ? 5
            : 4
          : clampedLv <= 3
          ? 4
          : clampedLv <= 7
          ? 3
          : 2,
      rescueMaxCharges:
        mapPattern === 'NORMAL'
          ? clampedLv <= 3
            ? 6
            : clampedLv <= 7
            ? 5
            : 4
          : clampedLv <= 3
          ? 4
          : clampedLv <= 7
          ? 3
          : 2,
      encourageCooldown: 0,
      encourageMaxCooldown: 20,
    },
    rescueCount: 0,
    compassHint: null,
    compassActiveUntil: 0,
    demonLordPower: 100,
    demonLordAwakening: getAwakeningFromPower(100, clampedLv),
    nextDemonEventAt:
      mapPattern === 'NORMAL'
        ? Math.round(66 - ((clampedLv - 1) / 9) * 8)
        : Math.round(62 - ((clampedLv - 1) / 9) * 8),
    demonLordEventBanner: null,
    bossAssessment: {
      tier: 'RISKY',
      ratio: 0.75,
      label: '戦力計測中…',
      shortHint: '探索して装備とLvを整えよう！',
      lastSpokenAt: -99,
      lastSpokenTier: null,
    },
    attackEffects: [],
    demonLordAssault: null,
    ancientBlessingStacks: 0,
    bossBattle: null,
    result: null,
    midStageTriggered: false,
    lateStageTriggered: false,
    seenEnemySprites: [],
    foundItemKeys: [],
    rngSeed: Date.now(),
  };
}

export function startExpedition(
  mapPattern: MapPattern,
  debugMode: boolean,
  partyJobs: JobId[],
  formationMode: FormationMode = 'SOLO',
  dungeonLevel = 1,
  progression?: ProgressionData,
  partyDraft?: PartyMemberDraft[],
  squadSeparators?: boolean[]
): GameState {
  const state = createLobbyState(
    mapPattern,
    debugMode,
    partyJobs,
    formationMode,
    dungeonLevel,
    progression,
    partyDraft,
    squadSeparators
  );
  state.phase = 'EXPLORING';

  addLog(
    state,
    'SYSTEM',
    'SYSTEM',
    `👑 魔王城 Lv.${state.dungeonLevel} 迷宮へ突入！魔物を退け、武装とレベルを上げて魔王を討伐せよ！`,
    false
  );
  state.heroes.forEach((h) => {
    revealAroundHero(state, h);
    addLog(state, h.id, 'INFO', pickDialogue(h.jobId, 'EXPLORE'));
  });
  setAlert(state, `魔王城 Lv.${state.dungeonLevel} 探索開始！強敵と罠に注意！`, 'INFO', 4.5);
  return state;
}

export function getExplorationRate(maze: MazeData): number {
  if (maze.totalWalkable <= 0) return 0;
  return Math.min(100, Math.round((maze.visitedCount / Math.max(1, maze.totalWalkable)) * 100));
}

export function getStageFromElapsed(elapsedSec: number): ExploreStage {
  if (elapsedSec < 90) return 'EARLY';
  if (elapsedSec < 210) return 'MID';
  return 'LATE';
}

function getAlliesNearby(state: GameState, pos: GridPos, radius: number, excludeId?: string): Hero[] {
  return state.heroes.filter(
    (h) => h.hp > 0 && h.id !== excludeId && manhattanDist(h.position, pos) <= radius
  );
}

function updateOmenForHero(state: GameState, hero: Hero): void {
  const dist = manhattanDist(hero.position, state.demonLordPos);
  const prev = hero.omenLevel;
  let next: 0 | 1 | 2 = 0;
  if (hero.jobId === 'SAGE') {
    if (dist <= 8) next = 2;
    else if (dist <= 15) next = 1;
  } else {
    if (dist <= 5) next = 2;
    else if (dist <= 11) next = 1;
  }
  hero.omenLevel = next;

  if (next > prev) {
    if (next === 2) {
      addLog(state, hero.id, 'OMEN', pickDialogue(hero.jobId, 'OMEN_ADJACENT'));
      setAlert(state, `🟣 ${hero.name}のすぐ近くに強烈な魔王の瘴気！`, 'OMEN', 4.5);
    } else if (next === 1) {
      addLog(state, hero.id, 'OMEN', pickDialogue(hero.jobId, 'OMEN_NEAR'));
    }
  }
}

function giveEquipToHero(state: GameState, hero: Hero, equipType: EquipItemType): void {
  const meta = EQUIP_META[equipType];
  // 1人あたり4枠満杯のときは「精錬吸収」で永続強化！魔王が強くなってもアイテム集めで追いつける！
  if (hero.equips.length >= 4) {
    recordFoundItem(state, meta.spriteKey);
    const refineScale = 1 + (Math.max(1, state.dungeonLevel) - 1) * 0.18;
    const addAtk = Math.round(4 * refineScale);
    const addDef = Math.round(2 * refineScale);
    const addHp = Math.round(22 * refineScale);
    hero.atk += addAtk;
    hero.def += addDef;
    hero.maxHp += addHp;
    hero.hp = hero.maxHp;
    hero.bossMultBonus = Number((hero.bossMultBonus + 0.06).toFixed(2));
    hero.mental = clamp(hero.mental + 20, 0, 100);
    gainHeroExp(state, hero, 55);
    addLog(
      state,
      hero.id,
      'INSPECT',
      `✨ 【${meta.name}】を精錬吸収！（永続 攻+${addAtk}/防+${addDef}/HP+${addHp}/対魔王+6% ＆ EXP+55！）`
    );
    maybeEmitReadinessComment(state, hero, true);
    return;
  }
  // レベルが上がるほどアイテム強化も伸びるが、Lv.10魔王を楽勝で吹き飛ばさない絶妙な伸び率に調整！
  const itemScale = 1 + (Math.max(1, state.dungeonLevel) - 1) * 0.22;
  const plusSuffix = state.dungeonLevel > 1 ? ` +${state.dungeonLevel - 1}` : '';

  const atkAdd = Math.round(meta.atkBonus * itemScale);
  const defAdd = Math.round(meta.defBonus * itemScale);
  const hpAdd = Math.round(meta.hpBonus * itemScale);
  const mpAdd = meta.mpBonus + (state.dungeonLevel >= 3 && meta.mpBonus > 0 ? 1 : 0);
  const bossAdd = Number((meta.bossMultBonus * (1 + (state.dungeonLevel - 1) * 0.22)).toFixed(2));

  hero.equips.push(equipType);
  hero.atk += atkAdd;
  hero.def += defAdd;
  hero.maxHp += hpAdd;
  hero.hp = Math.min(hero.maxHp, hero.hp + hpAdd + 24);
  hero.maxMp += mpAdd;
  hero.mp = Math.min(hero.maxMp, hero.mp + mpAdd);
  hero.speed = Number((hero.speed + meta.speedBonus).toFixed(2));
  hero.bossMultBonus = Number((hero.bossMultBonus + bossAdd).toFixed(2));
  if (equipType === 'PHOENIX_AMULET') {
    hero.reviveCharges += 1;
  }
  if (equipType === 'DRAGON_HEART') {
    hero.reviveCharges += 1;
    hero.regenPerSec += 4;
  }
  if (equipType === 'ANGEL_HALO') {
    hero.reviveCharges += 1;
    hero.regenPerSec += 3;
  }
  if (equipType === 'PHOENIX_CLOAK') {
    hero.reviveCharges += 1;
    hero.regenPerSec += 2;
  }
  if (equipType === 'VAMPIRE_FANG') {
    hero.lifestealPct = Math.min(0.6, Number((hero.lifestealPct + 0.22).toFixed(2)));
  }
  if (equipType === 'BERSERK_RING') {
    hero.lifestealPct = Math.min(0.65, Number((hero.lifestealPct + 0.25).toFixed(2)));
  }
  if (equipType === 'ABYSS_CRYSTAL_RING') {
    hero.lifestealPct = Math.min(0.65, Number((hero.lifestealPct + 0.18).toFixed(2)));
  }
  if (equipType === 'ASTRO_GLOBE') {
    state.compassActiveUntil = Math.max(state.compassActiveUntil, state.elapsedSec + 45);
  }
  if (equipType === 'CROWN_OF_KING') {
    hero.mental = 100;
  } else {
    hero.mental = clamp(hero.mental + 16, 0, 100);
  }
  recordFoundItem(state, meta.spriteKey);

  const parts: string[] = [];
  if (atkAdd > 0) parts.push(`攻撃+${atkAdd}`);
  if (defAdd > 0) parts.push(`防御+${defAdd}`);
  if (hpAdd > 0) parts.push(`HP+${hpAdd}`);
  if (mpAdd > 0) parts.push(`MP+${mpAdd}`);
  if (equipType === 'PHOENIX_AMULET') parts.push('自動復活+1');
  else if (equipType === 'DRAGON_HEART') parts.push('毎秒再生＆復活+1');
  else if (equipType === 'VAMPIRE_FANG') parts.push('HP吸収+22%');
  else if (bossAdd >= 0.12) parts.push(`対魔王+${Math.round(bossAdd * 100)}%`);
  const dynamicStatText = parts.join(' / ');

  addLog(state, hero.id, 'INSPECT', `✨ 武装強化！【${meta.name}${plusSuffix}】装備！（${dynamicStatText}）`);
  setAlert(state, `✨ ${hero.name}が【${meta.name}${plusSuffix}】を入手！（${dynamicStatText}）`, 'GOLD', 4.8);

  state.itemGetBanner = {
    id: makeLogId(),
    heroId: hero.id,
    heroName: hero.name,
    heroJobId: hero.jobId,
    itemName: `${meta.name}${plusSuffix}`,
    itemSpriteKey: meta.spriteKey,
    isEquip: true,
    powerUpText: dynamicStatText,
    rarity: EPIC_EQUIPS.has(equipType) || state.dungeonLevel >= 3 ? 'EPIC' : 'RARE',
    until: state.elapsedSec + 3.8,
  };
  maybeEmitReadinessComment(state, hero, true);
}

function giveItemToHero(state: GameState, hero: Hero, item: ItemType): void {
  const meta = ITEM_META[item];
  recordFoundItem(state, meta.spriteKey);

  // 時空の砂時計：入手即発動で魔王戦力を少し押し戻し(-14%)＆全員加速！
  if (item === 'CHRONO_SAND') {
    const beforeP = Math.round(state.demonLordPower);
    state.demonLordPower = Math.max(100, Number((state.demonLordPower - 14).toFixed(2)));
    state.demonLordAwakening = getAwakeningFromPower(state.demonLordPower, state.dungeonLevel);
    state.heroes.forEach((h) => {
      if (h.hp > 0) h.bardBuffUntil = Math.max(h.bardBuffUntil, state.elapsedSec + 22);
    });
    addLog(
      state,
      hero.id,
      'INSPECT',
      `⏳ 【${meta.name}】発動！時を巻き戻し魔王戦力を ${beforeP}% → ${Math.round(state.demonLordPower)}% へ押し戻した！`
    );
    setAlert(
      state,
      `⏳ 時空の砂時計発動！魔王戦力 -14%（現在 ${Math.round(state.demonLordPower)}%）＆全員加速！`,
      'GOLD',
      5
    );
    state.itemGetBanner = {
      id: makeLogId(),
      heroId: hero.id,
      heroName: hero.name,
      heroJobId: hero.jobId,
      itemName: meta.name,
      itemSpriteKey: meta.spriteKey,
      isEquip: false,
      powerUpText: '魔王戦力 -14% 巻き戻し＆全員22秒間加速！！',
      rarity: 'EPIC',
      until: state.elapsedSec + 3.8,
    };
    return;
  }

  // 叡智の古書：入手即発動で大量EXP+145！レベル上げの切り札！
  if (item === 'EXP_TOME') {
    addLog(state, hero.id, 'INSPECT', `📖 【${meta.name}】を読破！大量EXP+145を一気に獲得！！`);
    setAlert(state, `📖 ${hero.name}が【叡智の古書】で大幅レベルアップ！`, 'GOLD', 4.5);
    state.itemGetBanner = {
      id: makeLogId(),
      heroId: hero.id,
      heroName: hero.name,
      heroJobId: hero.jobId,
      itemName: meta.name,
      itemSpriteKey: meta.spriteKey,
      isEquip: false,
      powerUpText: '大量EXP+145獲得！一気にレベルアップ！！',
      rarity: 'EPIC',
      until: state.elapsedSec + 3.6,
    };
    gainHeroExp(state, hero, 145);
    return;
  }

  // 疾風の聖羽：入手即発動で30秒間超加速！
  if (item === 'SPEED_FEATHER') {
    hero.powerDrinkUntil = Math.max(hero.powerDrinkUntil, state.elapsedSec + 30);
    addLog(state, hero.id, 'INSPECT', `🪽 【${meta.name}】発動！30秒間 移動＆攻撃が超加速！！`);
    setAlert(state, `🪽 ${hero.name}が【疾風の聖羽】で30秒間超加速！`, 'GOLD', 4);
    state.itemGetBanner = {
      id: makeLogId(),
      heroId: hero.id,
      heroName: hero.name,
      heroJobId: hero.jobId,
      itemName: meta.name,
      itemSpriteKey: meta.spriteKey,
      isEquip: false,
      powerUpText: '30秒間 移動＆攻撃速度・戦闘力大幅UP！',
      rarity: 'RARE',
      until: state.elapsedSec + 3.4,
    };
    return;
  }

  if (item === 'COMPASS' || item === 'STAR_MAP') {
    const duration = item === 'STAR_MAP' ? 60 : 38;
    state.compassActiveUntil = Math.max(state.compassActiveUntil, state.elapsedSec + duration);
    const dir = getDirectionLabel(hero.position, state.demonLordPos);
    state.compassHint = {
      directionText: `${dir}の方角`,
      fromPos: { ...hero.position },
      foundAt: state.elapsedSec,
    };

    if (item === 'STAR_MAP') {
      // 星図：周囲14マスの広域マップを即座に開示！
      const { maze } = state;
      for (let dy = -14; dy <= 14; dy++) {
        for (let dx = -14; dx <= 14; dx++) {
          if (dx * dx + dy * dy > 14 * 14) continue;
          const nx = hero.position.x + dx;
          const ny = hero.position.y + dy;
          if (!inBounds(nx, ny, maze.width)) continue;
          const idx = tileIdx(nx, ny, maze.width);
          if (maze.seen[idx] === 0) {
            maze.seen[idx] = SEEN_MAPPED;
            if (maze.tiles[idx] === TILE_WALL || maze.tiles[idx] === TILE_SUSPICIOUS_WALL) {
              maze.mappedWallsCount += 1;
            }
          }
          if (maze.tiles[idx] === TILE_SUSPICIOUS_WALL) {
            maze.suspiciousSpotted[idx] = 1;
          }
        }
      }
      maze.renderVersion += 1;
    }

    addLog(
      state,
      hero.id,
      'INSPECT',
      item === 'STAR_MAP'
        ? `🗺️ 【魔王城の星図】発動！60秒間コンパス表示＆周囲広域マッピング！魔王は【${dir}】！`
        : `🧭 【魔導の羅針盤】起動！38秒間コンパスHUDで魔王の方角【${dir}】を指し示す！`
    );
    setAlert(
      state,
      `🧭 魔王コンパス起動（${duration}秒）！玉座は【${dir}】の方角！`,
      'GOLD',
      5.5
    );
    state.itemGetBanner = {
      id: makeLogId(),
      heroId: hero.id,
      heroName: hero.name,
      heroJobId: hero.jobId,
      itemName: meta.name,
      itemSpriteKey: meta.spriteKey,
      isEquip: false,
      powerUpText: `${duration}秒間 魔王コンパス表示（【${dir}】）！`,
      rarity: item === 'STAR_MAP' ? 'EPIC' : 'RARE',
      until: state.elapsedSec + 4.0,
    };
    return;
  }

  const maxSlots = hero.jobId === 'MERCHANT' ? 3 : 2;
  if (hero.items.length < maxSlots) {
    hero.items.push(item);
    addLog(state, hero.id, 'INFO', `${meta.emoji} 【${meta.name}】を手に入れた！`);
    setAlert(state, `🎁 ${hero.name}が【${meta.name}】を入手！`, 'GOLD', 3.6);
    state.itemGetBanner = {
      id: makeLogId(),
      heroId: hero.id,
      heroName: hero.name,
      heroJobId: hero.jobId,
      itemName: meta.name,
      itemSpriteKey: meta.spriteKey,
      isEquip: false,
      powerUpText: meta.desc,
      rarity: item === 'MEGA_ELIXIR' ? 'EPIC' : 'NORMAL',
      until: state.elapsedSec + 3.4,
    };
  } else {
    // 消耗品枠が満杯のときは経験値＆回復ボーナスへ変換（装備インフレ防止！）
    gainHeroExp(state, hero, 28);
    hero.hp = Math.min(hero.maxHp, hero.hp + 18);
    hero.mental = clamp(hero.mental + 6, 0, 100);
    addLog(state, hero.id, 'INFO', `✨ 荷物がいっぱいなので【${meta.name}】をその場で活用！（EXP+28 / HP+18）`);
  }
}

function randomLootItem(preferRare = false): ItemType {
  const r = Math.random();
  if (preferRare) {
    if (r < 0.14) return 'EXP_TOME';
    if (r < 0.25) return 'STAR_MAP';
    if (r < 0.36) return 'CHRONO_SAND';
    if (r < 0.48) return 'DRAGON_ELIXIR';
    if (r < 0.6) return 'STAR_BOMB';
    if (r < 0.72) return 'POWER_DRINK';
    if (r < 0.82) return 'MIRROR_SHIELD';
    if (r < 0.91) return 'REVIVE_FEATHER';
    return 'MEGA_ELIXIR';
  }
  if (r < 0.14) return 'POTION';
  if (r < 0.24) return 'EXP_TOME';
  if (r < 0.33) return 'COMPASS';
  if (r < 0.41) return 'HOLY_WATER';
  if (r < 0.49) return 'BOMB';
  if (r < 0.56) return 'STAR_BOMB';
  if (r < 0.63) return 'DRAGON_ELIXIR';
  if (r < 0.7) return 'POWER_DRINK';
  if (r < 0.77) return 'SPEED_FEATHER';
  if (r < 0.83) return 'MIRROR_SHIELD';
  if (r < 0.89) return 'CHRONO_SAND';
  if (r < 0.94) return 'ANTIDOTE';
  if (r < 0.97) return 'SMOKE_BOMB';
  return 'WARP_CRYSTAL';
}

function grantTreasureOrDrop(
  state: GameState,
  hero: Hero,
  highGrade: boolean,
  forceUltraRare = false
): void {
  if (forceUltraRare) {
    const unownedUltra = ULTRA_RARE_EQUIPS.filter((e) => !hero.equips.includes(e));
    const chosen =
      unownedUltra.length > 0 ? pickRandom(unownedUltra) : pickRandom(ULTRA_RARE_EQUIPS);
    giveEquipToHero(state, hero, chosen);
    return;
  }
  const merchantBonus = hero.jobId === 'MERCHANT' ? 0.16 : 0;
  const equipChance = Math.min(0.92, (highGrade ? 0.62 : 0.36) + merchantBonus);
  if (Math.random() < equipChance) {
    const pool = highGrade ? EQUIP_POOL : EQUIP_POOL.slice(0, 12);
    const unowned = pool.filter((e) => !hero.equips.includes(e));
    const chosen = unowned.length > 0 ? pickRandom(unowned) : pickRandom(pool);
    giveEquipToHero(state, hero, chosen);
    if (hero.jobId === 'MERCHANT') gainHeroExp(state, hero, 18);
  } else {
    giveItemToHero(state, hero, randomLootItem(highGrade));
  }
}

function triggerEncounterEvent(
  state: GameState,
  hero: Hero,
  enemy: EnemyEntity,
  isAmbush: boolean
): void {
  enemy.encountered = true;
  recordSeenEnemy(state, enemy.spriteId);
  if (
    hero.id === state.selectedHeroId ||
    enemy.isStrong ||
    enemy.isRareLoot ||
    enemy.isCalamity ||
    enemy.tier >= 3 ||
    isAmbush
  ) {
    state.encounterBanner = {
      id: makeLogId(),
      heroId: hero.id,
      heroName: hero.name,
      heroJobId: hero.jobId,
      enemyName: enemy.name,
      enemySpriteId: enemy.spriteId,
      enemyTier: enemy.tier,
      enemyHp: enemy.hp,
      enemyAtk: enemy.atk,
      isStrong: enemy.isStrong,
      isAmbush,
      isRareLoot: enemy.isRareLoot,
      isCalamity: enemy.isCalamity,
      until: state.elapsedSec + (enemy.isRareLoot || enemy.isCalamity ? 3.5 : 2.5),
    };
  }
}

function dispatchNearbyRescuers(state: GameState, sosHero: Hero): void {
  const isStrongHuntSos = Boolean(
    sosHero.sosReason &&
      (sosHero.sosReason.includes('強敵') || sosHero.sosReason.includes('災厄'))
  );
  const maxHelpers = isStrongHuntSos ? 3 : 2;
  let alreadyAssisting = state.heroes.filter(
    (h) => h.hp > 0 && h.assistingHeroId === sosHero.id
  ).length;
  if (alreadyAssisting >= maxHelpers) return;

  const candidates = state.heroes
    .filter((other) => {
      if (other.id === sosHero.id || other.hp <= 0) return false;
      if (other.isSos || other.trappedUntil > state.elapsedSec) return false;
      if (other.aiState === 'COMBAT' || other.aiState === 'LOW_MENTAL_STALL') return false;
      if (other.assistingHeroId) return false;
      if (other.hp / other.maxHp < 0.45) return false;
      const sameSquad = other.squadId !== null && other.squadId === sosHero.squadId;
      const isDutyHero =
        sameSquad ||
        other.trait === 'TEAM_PLAYER' ||
        other.jobId === 'KNIGHT' ||
        other.jobId === 'PALADIN' ||
        other.jobId === 'PRIEST' ||
        other.jobId === 'HERO';
      const noticeRange = isStrongHuntSos
        ? isDutyHero
          ? 42
          : 34
        : isDutyHero
        ? 28
        : 20;
      return manhattanDist(other.position, sosHero.position) <= noticeRange;
    })
    .sort(
      (a, b) =>
        manhattanDist(a.position, sosHero.position) -
        manhattanDist(b.position, sosHero.position)
    );

  for (const helper of candidates) {
    if (alreadyAssisting >= maxHelpers) break;
    const path = findPathKnownMazeBFS(state.maze, helper.position, sosHero.position, 2800);
    if (path.length === 0) continue;

    helper.assistingHeroId = sosHero.id;
    helper.aiState = 'ASSISTING';
    helper.path = path;
    helper.moveTarget = null;
    helper.moveProgress = 0;
    alreadyAssisting += 1;

    addLog(
      state,
      helper.id,
      'INFO',
      isStrongHuntSos
        ? `🏃 ${sosHero.name}の強敵SOSを受信！加勢して一緒にぶっ倒すぞ！！`
        : `🏃 ${sosHero.name}のSOSに気づいた！今すぐ助けに向かうぞ！！`
    );
    setAlert(
      state,
      isStrongHuntSos
        ? `⚔️ ${helper.name}が${sosHero.name}の強敵SOSに応答！共闘討伐へ急行中！`
        : `🏃 ${helper.name}が${sosHero.name}のSOSに気づき自律援護へ急行！`,
      'GOLD',
      4.5
    );
  }
}

function triggerSos(state: GameState, hero: Hero, reason: string): void {
  if (hero.isSos) return;
  hero.isSos = true;
  hero.sosReason = reason;
  hero.sosSince = state.elapsedSec;
  addLog(state, hero.id, 'SOS', `🆘 ${pickDialogue(hero.jobId, 'SOS')}`);
  setAlert(state, `🆘 ${hero.name}が救援要請！（${reason}）`, 'SOS', 5);
  dispatchNearbyRescuers(state, hero);

  state.heroes.forEach((other) => {
    if (other.id !== hero.id && other.hp > 0 && manhattanDist(other.position, hero.position) <= 4) {
      const resist = other.jobId === 'HERO' || other.jobId === 'KNIGHT' ? 0.5 : 1;
      other.mental = clamp(other.mental - 6 * resist, 0, 100);
    }
  });
}

function resolveRescue(state: GameState, hero: Hero, byWho: string): void {
  if (!hero.isSos) return;
  hero.isSos = false;
  hero.sosReason = null;
  hero.sosSince = null;
  state.rescueCount += 1;
  hero.stats.timesRescued += 1;
  hero.mental = clamp(hero.mental + 24, 0, 100);

  state.heroes.forEach((h) => {
    if (h.assistingHeroId === hero.id) {
      h.assistingHeroId = null;
      if (h.aiState === 'ASSISTING') {
        h.aiState = 'EXPLORING';
        h.path = [];
      }
      h.mental = clamp(h.mental + 10, 0, 100);
    }
  });

  addLog(state, hero.id, 'INFO', `✨ ${pickDialogue(hero.jobId, 'RESCUED')}（${byWho}！）`);
  setAlert(state, `✨ 救出成功！${hero.name}が危機を脱した！（計${state.rescueCount}回）`, 'GOLD', 4.5);
}

function openSuspiciousWall(state: GameState, hero: Hero, wallPos: GridPos): void {
  const { maze } = state;
  const idx = tileIdx(wallPos.x, wallPos.y, maze.width);
  if (maze.tiles[idx] !== TILE_SUSPICIOUS_WALL) return;

  maze.tiles[idx] = TILE_HIDDEN_PASSAGE;
  maze.seen[idx] = SEEN_VISITED;
  maze.suspiciousSpotted[idx] = 0;
  maze.visitedCount += 1;
  maze.totalWalkable += 1;

  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const nx = wallPos.x + dx;
      const ny = wallPos.y + dy;
      if (!inBounds(nx, ny, maze.width)) continue;
      if (!hasLineOfSight(maze.tiles, maze.width, wallPos, { x: nx, y: ny })) continue;
      const nIdx = tileIdx(nx, ny, maze.width);
      if (maze.seen[nIdx] === 0) {
        maze.seen[nIdx] = SEEN_MAPPED;
        if (maze.tiles[nIdx] === TILE_WALL || maze.tiles[nIdx] === TILE_SUSPICIOUS_WALL) {
          maze.mappedWallsCount += 1;
        }
      }
    }
  }
  maze.renderVersion += 1;

  hero.stats.hiddenFound += 1;
  state.ancientBlessingStacks += 1;
  hero.mental = clamp(hero.mental + 16, 0, 100);
  gainHeroExp(state, hero, 45);

  const dir = getDirectionLabel(hero.position, state.demonLordPos);
  state.compassHint = {
    directionText: `${dir}の方角`,
    fromPos: { ...hero.position },
    foundAt: state.elapsedSec,
  };

  addLog(
    state,
    hero.id,
    'INSPECT',
    `🚪 ゴゴゴゴ…！怪しい壁が開いて隠し通路が出現！古代の加護+1＆魔王は【${dir}】！`
  );
  setAlert(state, `🚪 ${hero.name}が怪しい壁を開通！隠し通路＆武具発見！`, 'GOLD', 5.5);
  grantTreasureOrDrop(state, hero, true);
}

function rallyNearbySquadToEnemy(state: GameState, initiator: Hero, enemy: EnemyEntity): void {
  state.heroes.forEach((ally) => {
    if (ally.id === initiator.id || ally.hp <= 0) return;
    if (ally.trappedUntil > state.elapsedSec || ally.aiState === 'COMBAT') return;
    const sameSquad = ally.squadId !== null && ally.squadId === initiator.squadId;
    const dist = manhattanDist(ally.position, enemy.position);
    if ((sameSquad && dist <= 7) || dist <= 3) {
      ally.aiState = 'COMBAT';
      if (dist > 1) {
        ally.path = findPathKnownMazeBFS(state.maze, ally.position, enemy.position, 600);
      }
      addLog(state, ally.id, 'COMBAT', `⚔️ ${initiator.name}と共闘だ！複数人で囲んで倒すぞ！`);
    }
  });
}

function engageEnemyWithHero(state: GameState, hero: Hero, enemy: EnemyEntity): void {
  if (enemy.hp <= 0) return;
  const firstEncounter = !enemy.encountered;
  enemy.inCombat = true;
  enemy.moveTarget = null;
  enemy.moveProgress = 0;

  let isAmbush = false;
  if (enemy.isMimic && firstEncounter) {
    const idx = tileIdx(enemy.position.x, enemy.position.y, state.maze.width);
    if (!enemy.exposedWeakness && state.maze.scanUntil[idx] <= state.elapsedSec) {
      isAmbush = true;
      const ambushDmg = 18 + Math.floor(Math.random() * 9);
      hero.hp = Math.max(1, hero.hp - ambushDmg);
      hero.mental = clamp(hero.mental - 13, 0, 100);
      addLog(state, hero.id, 'COMBAT', `🧰 宝箱と思ったらミミックだ！！不意打ちHP-${ambushDmg}！`);
      hero.lastCombatVisual = { actor: 'ENEMY', amount: ambushDmg, label: '不意打ち！', at: state.elapsedSec };
    } else {
      enemy.exposedWeakness = true;
      addLog(state, hero.id, 'INSPECT', '🧰 ミミックを見破った！先制攻撃だ！');
    }
  } else if (firstEncounter) {
    addLog(state, hero.id, 'COMBAT', `${enemy.emoji} ${enemy.name}と遭遇！${pickDialogue(hero.jobId, 'COMBAT')}`);
  }

  hero.aiState = 'COMBAT';
  hero.path = [];
  hero.moveTarget = null;
  hero.moveProgress = 0;

  if (firstEncounter) {
    rallyNearbySquadToEnemy(state, hero, enemy);
    triggerEncounterEvent(state, hero, enemy, isAmbush);
  }

  // 強敵・災厄級・高ティア敵との遭遇時に味方が少ないときは即座にSOSを出して仲間を呼ぶ！
  if ((enemy.isStrong || enemy.isCalamity || enemy.tier >= 3) && !hero.isSos) {
    const nearbyAlliesCount = getAlliesNearby(state, enemy.position, 3, hero.id).length;
    if (nearbyAlliesCount < 2) {
      const reasonTag = enemy.isCalamity
        ? `災厄級【${enemy.name}】討伐SOS`
        : `強敵【${enemy.name}】共闘SOS`;
      triggerSos(state, hero, reasonTag);
      addLog(
        state,
        hero.id,
        'SOS',
        `🆘 強敵【${enemy.name}】と交戦開始！1人じゃ厳しい、みんな駆けつけて一緒に倒そう！！`
      );
    }
  }
}

/**
 * この勇者が単独では避けたい強敵・災厄級の危険座標一覧を返す（別ルート迂回探索用）
 * 仲間がそばに2人以上いる／援護急行中／すでに強敵へ突撃中は迂回しない！
 */
function getDangerousEnemyPositions(state: GameState, hero: Hero): GridPos[] {
  if (hero.assistingHeroId || hero.isRallied) return [];
  const nearbyAllies = getAlliesNearby(state, hero.position, 5, hero.id).length;
  if (nearbyAllies >= 2) return [];

  const zones: GridPos[] = [];
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.isMimic || e.isRareLoot) continue;
    const isThreat = e.isCalamity || e.tier >= 3 || (e.isStrong && e.atk >= hero.maxHp * 0.22);
    if (!isThreat) continue;
    const d = manhattanDist(hero.position, e.position);
    if (d <= 14 && (e.encountered || hasLineOfSight(state.maze.tiles, state.maze.width, hero.position, e.position))) {
      zones.push(e.position);
    }
  }
  return zones;
}

/**
 * 強い敵が視界（壁遮蔽込み）に入ったときの自律判断：
 * - 近くに援軍に来られる仲間がいれば「SOSを出して安全距離で待機→仲間が到着次第みんなで共闘突入」！
 * - 回避する場合は「行ったり来たり」せず、強敵周辺を除外した【別の迂回ルート】を即座に探索して進行！
 * - 迂回路もない袋小路なら仲間を呼ぶか、味方の方へ合流撤退して立ち往生を完全防止！
 */
function tryFleeFromStrongEnemyInSight(state: GameState, hero: Hero): boolean {
  if (
    hero.hp <= 0 ||
    hero.command !== 'EXPLORE' ||
    hero.assistingHeroId ||
    hero.isRallied ||
    hero.aiState === 'FLEEING' ||
    hero.aiState === 'COMBAT'
  ) {
    return false;
  }

  const scaryEnemy = state.enemies.find((e) => {
    if (e.hp <= 0 || e.isMimic || e.isRareLoot) return false;
    const d = manhattanDist(hero.position, e.position);
    if (d < 2 || d > 5) return false;
    const isThreat = e.isCalamity || e.tier >= 3 || (e.isStrong && e.atk >= hero.maxHp * 0.22);
    if (!isThreat) return false;
    return hasLineOfSight(state.maze.tiles, state.maze.width, hero.position, e.position);
  });

  if (!scaryEnemy) return false;
  scaryEnemy.encountered = true;
  recordSeenEnemy(state, scaryEnemy.spriteId);

  const alliesClose = getAlliesNearby(state, hero.position, 5, hero.id);
  const alliesCloseCount = alliesClose.length;

  // すでに強敵発見SOSを出して仲間を待っている場合の連携挙動！
  if (hero.isSos && (hero.sosReason?.includes('強敵') || hero.sosReason?.includes('災厄'))) {
    if (alliesCloseCount >= 1) {
      // 仲間が駆けつけた！一緒に突撃して強敵を討伐する！
      hero.path = findPathKnownMazeBFS(state.maze, hero.position, scaryEnemy.position, 600);
      hero.aiState = 'EXPLORING';
      hero.actionCooldown = 0.15;
      addLog(
        state,
        hero.id,
        'COMBAT',
        `⚔️ ${alliesClose[0].name}が来てくれた！みんなで強敵【${scaryEnemy.name}】を囲んで倒すぞ！！`
      );
      return false;
    }
    const waited = state.elapsedSec - (hero.sosSince ?? state.elapsedSec);
    if (waited < 15) {
      // 援軍到着まで少し距離を取りつつ待機（距離2以下なら1〜2歩だけ離れる）
      if (manhattanDist(hero.position, scaryEnemy.position) <= 2) {
        const safeStep = getWalkableNeighbors(state.maze, hero.position).sort(
          (a, b) => manhattanDist(b, scaryEnemy.position) - manhattanDist(a, scaryEnemy.position)
        )[0];
        if (safeStep && manhattanDist(safeStep, scaryEnemy.position) > manhattanDist(hero.position, scaryEnemy.position)) {
          hero.path = [safeStep];
          hero.moveTarget = null;
          hero.moveProgress = 0;
          return true;
        }
      }
      hero.moveTarget = null;
      hero.moveProgress = 0;
      hero.path = [];
      hero.actionCooldown = 1.1;
      return true;
    }
    // 一定時間待っても誰も来なければSOS解除して別ルート迂回へ切り替え
    hero.isSos = false;
    hero.sosReason = null;
  }

  // すでに十分な仲間（2人以上）と一緒なら逃げずに堂々と戦う！
  if (alliesCloseCount >= 2 && hero.hp >= hero.maxHp * 0.45) {
    return false;
  }

  // 別の迂回ルートがあるか事前チェック（強敵の半径4マスを完全除外したルート探索！）
  const dangerZones = getDangerousEnemyPositions(state, hero);
  if (!dangerZones.some((z) => samePos(z, scaryEnemy.position))) {
    dangerZones.push(scaryEnemy.position);
  }
  const otherLeadersPos = state.heroes
    .filter((o) => o.id !== hero.id && o.hp > 0 && (o.squadId === null || o.squadId !== hero.squadId))
    .map((o) => o.position);
  const awayDx = Math.sign(hero.position.x - scaryEnemy.position.x);
  const awayDy = Math.sign(hero.position.y - scaryEnemy.position.y);
  // 強敵から遠ざかる・もしくは直角方向への別ルートを優先探索
  const detourDir =
    awayDx === 0 && awayDy === 0
      ? { dx: 1, dy: 0 }
      : Math.random() < 0.5
      ? { dx: awayDx, dy: awayDy }
      : { dx: -awayDy || awayDx, dy: awayDx || awayDy };
  const detourPath = findNearestUnvisitedPath(
    state.maze,
    hero.position,
    otherLeadersPos,
    detourDir,
    5600,
    dangerZones,
    4
  );

  // 援軍に駆けつけられる健康な仲間が38マス以内にいるかチェック
  const potentialHelpers = state.heroes.filter(
    (other) =>
      other.id !== hero.id &&
      other.hp > other.maxHp * 0.42 &&
      !other.isSos &&
      other.aiState !== 'COMBAT' &&
      other.trappedUntil <= state.elapsedSec &&
      manhattanDist(other.position, hero.position) <= 38
  );

  // 仲間を呼んで一緒に立ち向かう判断（迂回路がない袋小路なら最優先で仲間を呼ぶ！）
  const noDetourAvailable = detourPath.length < 2;
  if (alliesCloseCount === 0 && potentialHelpers.length >= 1 && hero.hp >= hero.maxHp * 0.46) {
    const isFighter =
      hero.jobId === 'HERO' ||
      hero.jobId === 'WARRIOR' ||
      hero.jobId === 'KNIGHT' ||
      hero.jobId === 'PALADIN' ||
      hero.jobId === 'DARK_KNIGHT' ||
      hero.jobId === 'DRAGOON' ||
      hero.jobId === 'SAMURAI' ||
      hero.jobId === 'VALKYRIE' ||
      hero.jobId === 'RUNE_KNIGHT' ||
      hero.jobId === 'MARTIAL_ARTIST';
    const callAlliesProb = noDetourAvailable
      ? 0.96
      : (isFighter ? 0.64 : 0.48) +
        (potentialHelpers.length >= 2 ? 0.16 : 0) +
        (hero.trait === 'TEAM_PLAYER' ? 0.2 : 0) +
        (hero.trait === 'AGGRESSIVE' ? 0.14 : 0) +
        (hero.trait === 'CAUTIOUS' ? -0.16 : 0) +
        (hero.rarity === 'SSR' || hero.rarity === 'SR' ? 0.1 : -0.05) +
        (hero.mental < 40 ? -0.18 : 0);

    if (Math.random() < clamp(callAlliesProb, 0.24, 0.96)) {
      const tag = scaryEnemy.isCalamity
        ? `災厄級【${scaryEnemy.name}】発見・共闘要請`
        : `強敵【${scaryEnemy.name}】発見・共闘要請`;
      triggerSos(state, hero, tag);
      hero.moveTarget = null;
      hero.moveProgress = 0;
      hero.path = [];
      hero.actionCooldown = 1.5;
      addLog(
        state,
        hero.id,
        'SOS',
        noDetourAvailable
          ? `🆘 強敵【${scaryEnemy.name}】に道を塞がれた！みんな駆けつけて一緒に倒そう！！`
          : `🆘 強敵【${scaryEnemy.name}】を発見！仲間を呼んでみんなで囲んで倒そう！！`
      );
      return true;
    }
  }

  // 別ルート迂回でスマートに回避する判断（もう単純な4歩バック→行ったり来たりはしない！）
  const isSquishy =
    hero.jobId === 'MAGE' ||
    hero.jobId === 'PRIEST' ||
    hero.jobId === 'SCHOLAR' ||
    hero.jobId === 'BARD' ||
    hero.jobId === 'ASTROLOGER' ||
    hero.jobId === 'CHRONOMANCER';
  const avoidOnSightProb =
    (isSquishy ? 0.68 : 0.42) +
    (scaryEnemy.isCalamity ? 0.3 : 0) +
    (hero.rarity === 'C' ? 0.22 : hero.rarity === 'SSR' ? -0.18 : 0) +
    (hero.trait === 'CAUTIOUS' ? 0.28 : 0) +
    (hero.trait === 'AGGRESSIVE' ? -0.22 : 0) +
    (hero.mental < 45 ? 0.24 : 0) +
    (hero.hp / hero.maxHp < 0.72 ? 0.25 : 0) +
    (alliesCloseCount === 0 ? 0.2 : -0.18 * alliesCloseCount) -
    hero.equips.length * 0.08;

  if (Math.random() >= clamp(avoidOnSightProb, 0.14, 0.94)) return false;

  if (detourPath.length >= 2) {
    hero.aiState = 'EXPLORING';
    hero.path = detourPath;
    hero.moveTarget = null;
    hero.moveProgress = 0;
    addLog(
      state,
      hero.id,
      'INFO',
      `🧭 強敵【${scaryEnemy.name}】を回避！別の迂回ルートへ切り替えて探索を進めます！`
    );
    return true;
  }

  // 迂回路が全く見つからない場合：一番近い味方の元へ合流して立ち往生を回避！
  const nearestAlly = state.heroes
    .filter((o) => o.id !== hero.id && o.hp > 0 && o.trappedUntil <= state.elapsedSec)
    .sort((a, b) => manhattanDist(hero.position, a.position) - manhattanDist(hero.position, b.position))[0];
  if (nearestAlly) {
    const regroupPath = findPathKnownMazeBFS(
      state.maze,
      hero.position,
      nearestAlly.position,
      2000,
      dangerZones,
      3
    );
    if (regroupPath.length > 0) {
      hero.aiState = 'FLEEING';
      hero.path = regroupPath.slice(0, 12);
      hero.moveTarget = null;
      hero.moveProgress = 0;
      addLog(
        state,
        hero.id,
        'MENTAL_LOW',
        `💨 強敵【${scaryEnemy.name}】を避けて${nearestAlly.name}の元へ合流しに行くぞ！`
      );
      return true;
    }
  }

  return false;
}

function handleEnterTile(state: GameState, hero: Hero): void {
  revealAroundHero(state, hero);
  updateOmenForHero(state, hero);

  // 魔王の玉座の視界内(距離2以内)に入ったら即発見＆決戦カットシーン突入！
  if (
    manhattanDist(hero.position, state.demonLordPos) <= 2 &&
    hasLineOfSight(state.maze.tiles, state.maze.width, hero.position, state.demonLordPos)
  ) {
    enterBossBattle(state, hero.id, false);
    return;
  }

  // 近くにいる罠足止め中の味方を即救出
  const trappedAllies = getAlliesNearby(state, hero.position, 1, hero.id).filter(
    (a) => a.trappedUntil > state.elapsedSec
  );
  trappedAllies.forEach((ally) => {
    ally.trappedUntil = 0;
    ally.aiState = 'EXPLORING';
    resolveRescue(state, ally, `${hero.name}の駆けつけ救出`);
  });

  // 隣接1マス以内の未開封宝箱を回収
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 1) continue;
      const nearbyEv = getEventAt(state.maze, {
        x: hero.position.x + dx,
        y: hero.position.y + dy,
      });
      if (nearbyEv && nearbyEv.type === 'TREASURE' && !nearbyEv.cleared) {
        nearbyEv.cleared = true;
        addLog(state, hero.id, 'INFO', '🎁 宝箱を見つけて開封した！');
        grantTreasureOrDrop(state, hero, false);
        gainHeroExp(state, hero, 20);
        hero.mental = clamp(hero.mental + 7, 0, 100);
      }
    }
  }

  // 移動敵・ミミックとの接触チェック（距離1以内）
  const contactedEnemy = state.enemies.find(
    (e) => e.hp > 0 && manhattanDist(hero.position, e.position) <= 1
  );
  if (contactedEnemy) {
    engageEnemyWithHero(state, hero, contactedEnemy);
    return;
  }

  // 強い敵が視界に入ったら即座に回避逃走！
  if (tryFleeFromStrongEnemyInSight(state, hero)) {
    return;
  }

  // === 怪しい壁を性格に応じて各自が勝手に調べる！ ===
  const adjSuspicious = findAdjacentSuspiciousWalls(state.maze, hero.position, 2);
  if (
    adjSuspicious.length > 0 &&
    hero.command === 'EXPLORE' &&
    !hero.assistingHeroId &&
    !hero.isRallied
  ) {
    const targetWall = adjSuspicious[0];
    const wKey = posKey(targetWall.x, targetWall.y);
    const wIdx = tileIdx(targetWall.x, targetWall.y, state.maze.width);
    const spotted = state.maze.suspiciousSpotted[wIdx] === 1;

    if (spotted && !hero.checkedWalls.includes(wKey)) {
      hero.checkedWalls.push(wKey);
      if (hero.items.includes('BOMB') && Math.random() < 0.5) {
        const bIdx = hero.items.indexOf('BOMB');
        hero.items.splice(bIdx, 1);
        addLog(state, hero.id, 'INSPECT', '💣 怪しい壁を爆弾で吹き飛ばした！');
        openSuspiciousWall(state, hero, targetWall);
      } else if (Math.random() < getAutoInspectProbability(hero)) {
        // 各自の判断で勝手に調査開始！
        hero.command = 'INSPECT';
        hero.aiState = 'INSPECTING';
        hero.inspectProgress = 0;
        hero.path = [];
        hero.moveTarget = null;
        hero.moveProgress = 0;
        const slow = getEffectiveInspectSpeed(hero) < 0.7;
        addLog(
          state,
          hero.id,
          'INSPECT',
          slow
            ? '🔍 おっ、怪しい壁だ！調べるの苦手だけど、ちょっと調べてみるか…（時間かかりそう）'
            : '🔍 怪しい壁を見つけた！勝手に調べて道を開けてみるぞ！'
        );
        return;
      } else {
        addLog(state, hero.id, 'INFO', '👀 怪しい壁っぽいが…まあいいか、先へ進もう！');
      }
    }
  }

  const ev = getEventAt(state.maze, hero.position);
  if (!ev) return;

  if (ev.type === 'DEMON_LORD') {
    enterBossBattle(state, hero.id, false);
    return;
  }

  // === 4種類のトラップチェック（強制ワープ・吹き飛ばし強制移動・猛毒・拘束） ===
  if (ev.type === 'TRAP' && !ev.trapDisarmed && !ev.cleared) {
    if (
      hero.jobId === 'THIEF' ||
      hero.jobId === 'ENGINEER' ||
      (hero.jobId === 'NINJA' && Math.random() < 0.82)
    ) {
      ev.trapDisarmed = true;
      ev.cleared = true;
      gainHeroExp(state, hero, 24);
      addLog(
        state,
        hero.id,
        'INSPECT',
        hero.jobId === 'ENGINEER'
          ? `🔧 魔導ツールで${ev.name}を瞬時に解体解除したぜ！`
          : hero.jobId === 'NINJA'
          ? `🥷 忍の眼力で${ev.name}を無力化したでござる！`
          : `🗡️ ${ev.name}を鮮やかに解除したぜ！`
      );
      return;
    }
    if (hero.jobId === 'HUNTER' && Math.random() < 0.58) {
      ev.trapDisarmed = true;
      ev.cleared = true;
      gainHeroExp(state, hero, 20);
      addLog(state, hero.id, 'INSPECT', `🏹 狩人の勘で${ev.name}を見切って回避したぜ！`);
      return;
    }
    if ((hero.jobId === 'SCHOLAR' || hero.jobId === 'MERCHANT') && Math.random() < 0.4) {
      ev.trapDisarmed = true;
      ev.cleared = true;
      gainHeroExp(state, hero, 20);
      addLog(state, hero.id, 'INSPECT', `📚 ${ev.name}の構造を見抜いて解除しました！`);
      return;
    }
    if (hero.jobId === 'JESTER' && Math.random() < 0.22) {
      ev.trapDisarmed = true;
      ev.cleared = true;
      addLog(state, hero.id, 'INSPECT', '🃏 変なステップで罠を回避しちゃった！');
      return;
    }

    const trapKind = ev.trapKind ?? 'SNARE';
    ev.trapDisarmed = true;
    ev.cleared = true;
    hero.stats.trapsTriggered += 1;

    if (trapKind === 'TELEPORT') {
      // 🌀 強制転移トラップ：迷宮内の別の通行可能タイル(12〜24マス先)へ強制ワープ！
      const candidates: GridPos[] = [];
      for (let ty = 4; ty < state.maze.height - 4; ty++) {
        for (let tx = 4; tx < state.maze.width - 4; tx++) {
          const d = Math.abs(tx - hero.position.x) + Math.abs(ty - hero.position.y);
          if (d >= 12 && d <= 24 && isWalkableTile(state.maze.tiles[tileIdx(tx, ty, state.maze.width)])) {
            if (!(tx === state.demonLordPos.x && ty === state.demonLordPos.y)) {
              candidates.push({ x: tx, y: ty });
            }
          }
        }
      }
      if (candidates.length > 0) {
        const dest = pickRandom(candidates);
        hero.prevPosition = { ...hero.position };
        hero.position = { ...dest };
        hero.moveTarget = null;
        hero.moveProgress = 0;
        hero.path = [];
        hero.mental = clamp(hero.mental - 14, 0, 100);
        revealAroundHero(state, hero);
        updateOmenForHero(state, hero);
        addLog(
          state,
          hero.id,
          'SOS',
          `🌀 強制転移トラップを踏んだ！！地点(${dest.x},${dest.y})へ飛ばされたーーっ！！`
        );
        setAlert(state, `🌀 罠発動！${hero.name}が別の場所(${dest.x},${dest.y})へ強制ワープ！`, 'OMEN', 5);
        return;
      }
    }

    if (trapKind === 'WIND') {
      // 💨 暴風吹き飛ばし床：5〜8マス先の通路へ強制移動＋小ダメージ！
      const dmg = 10 + Math.floor(Math.random() * 6);
      hero.hp = Math.max(1, hero.hp - dmg);
      hero.mental = clamp(hero.mental - 9, 0, 100);
      const windCandidates: GridPos[] = [];
      for (let dy = -8; dy <= 8; dy++) {
        for (let dx = -8; dx <= 8; dx++) {
          const d = Math.abs(dx) + Math.abs(dy);
          const nx = hero.position.x + dx;
          const ny = hero.position.y + dy;
          if (d >= 5 && d <= 8 && inBounds(nx, ny, state.maze.width)) {
            if (isWalkableTile(state.maze.tiles[tileIdx(nx, ny, state.maze.width)]) && !samePos({ x: nx, y: ny }, state.demonLordPos)) {
              windCandidates.push({ x: nx, y: ny });
            }
          }
        }
      }
      if (windCandidates.length > 0) {
        const dest = pickRandom(windCandidates);
        hero.prevPosition = { ...hero.position };
        hero.position = { ...dest };
        hero.moveTarget = null;
        hero.moveProgress = 0;
        hero.path = [];
        revealAroundHero(state, hero);
        updateOmenForHero(state, hero);
        addLog(state, hero.id, 'SOS', `💨 暴風トラップだ！(${dest.x},${dest.y})まで吹き飛ばされた！（HP-${dmg}）`);
        setAlert(state, `💨 ${hero.name}が暴風トラップで強制移動させられた！`, 'SOS', 4.5);
        return;
      }
    }

    if (trapKind === 'POISON') {
      // ☠️ 猛毒ガス罠：長時間(12秒)じわじわHPを削る猛毒状態に！
      const dmg = 12 + Math.floor(Math.random() * 8);
      hero.hp = Math.max(1, hero.hp - dmg);
      hero.poisonTicks = Math.max(hero.poisonTicks, 12);
      hero.mental = clamp(hero.mental - 11, 0, 100);
      addLog(state, hero.id, 'SOS', `☠️ 猛毒ガスを吸い込んだ！体が痺れて毒が回っている…！（HP-${dmg} / 猛毒）`);
      setAlert(state, `☠️ ${hero.name}が猛毒トラップにかかった！解毒や回復を！`, 'SOS', 4.5);
      return;
    }

    // ⛓️ 鉄の拘束トラップ
    const trapDmg = 18 + Math.floor(Math.random() * 12);
    hero.hp = Math.max(1, hero.hp - trapDmg);
    hero.mental = clamp(hero.mental - 13, 0, 100);
    hero.trappedUntil = state.elapsedSec + 11;
    hero.aiState = 'TRAPPED';
    hero.path = [];
    if (Math.random() < 0.45) hero.poisonTicks = Math.max(hero.poisonTicks, 6);
    addLog(state, hero.id, 'SOS', `💥 ${pickDialogue(hero.jobId, 'TRAP')}（HP-${trapDmg}）`);
    triggerSos(state, hero, '鉄の拘束罠で足止め');
  }
}

function completeTileInspect(state: GameState, hero: Hero): void {
  hero.inspectProgress = 0;

  const suspiciousWalls = findAdjacentSuspiciousWalls(state.maze, hero.position, 2);
  if (suspiciousWalls.length > 0) {
    openSuspiciousWall(state, hero, suspiciousWalls[0]);
    hero.command = 'EXPLORE';
    return;
  }

  const ev = getEventAt(state.maze, hero.position);
  if (ev) {
    ev.inspected = true;
    if (ev.type === 'TRAP' && !ev.trapDisarmed) {
      ev.trapDisarmed = true;
      ev.cleared = true;
      addLog(state, hero.id, 'INSPECT', '🔧 罠を安全に解除した！');
      hero.command = 'EXPLORE';
      return;
    }
    if (ev.type === 'TREASURE' && !ev.cleared) {
      ev.cleared = true;
      addLog(state, hero.id, 'INSPECT', `🎁 ${pickDialogue(hero.jobId, 'INSPECT_FOUND')}`);
      grantTreasureOrDrop(state, hero, true);
      hero.command = 'EXPLORE';
      return;
    }
  }

  // 近くに擬態ミミックがいれば看破
  const nearMimic = state.enemies.find(
    (e) => e.hp > 0 && e.isMimic && manhattanDist(hero.position, e.position) <= 2
  );
  if (nearMimic) {
    nearMimic.exposedWeakness = true;
    const bonus = Math.round(nearMimic.maxHp * 0.25);
    nearMimic.hp = Math.max(1, nearMimic.hp - bonus);
    addLog(state, hero.id, 'INSPECT', `🧰 ミミック看破！先制ダメージ ${bonus}！`);
    hero.command = 'EXPLORE';
    return;
  }

  const { maze } = state;
  let spottedWall = false;
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const nx = hero.position.x + dx;
      const ny = hero.position.y + dy;
      if (!inBounds(nx, ny, maze.width)) continue;
      if (!hasLineOfSight(maze.tiles, maze.width, hero.position, { x: nx, y: ny })) continue;
      const idx = tileIdx(nx, ny, maze.width);
      if (maze.seen[idx] === 0) {
        maze.seen[idx] = SEEN_MAPPED;
        if (maze.tiles[idx] === TILE_WALL || maze.tiles[idx] === TILE_SUSPICIOUS_WALL) {
          maze.mappedWallsCount += 1;
        }
      }
      if (maze.tiles[idx] === TILE_SUSPICIOUS_WALL) {
        maze.suspiciousSpotted[idx] = 1;
        spottedWall = true;
      }
    }
  }
  maze.renderVersion += 1;

  if (spottedWall) {
    addLog(state, hero.id, 'INSPECT', '🔍 周囲を精査して「怪しい壁」の位置を特定したぞ！');
  } else if (Math.random() < 0.42) {
    grantTreasureOrDrop(state, hero, false);
  } else {
    addLog(state, hero.id, 'INSPECT', '🔍 周囲の壁と通路を精密マッピング完了！異常なし！');
  }
  hero.command = 'EXPLORE';
}

function tryAutoUseItems(
  state: GameState,
  hero: Hero,
  inCombat: boolean,
  enemy: EnemyEntity | null
): boolean {
  // 0. 蘇生の聖羽: 倒れている仲間がいれば即蘇生！
  if (hero.items.includes('REVIVE_FEATHER')) {
    const fallen = state.heroes.find((h) => h.hp <= 0);
    if (fallen) {
      const idx = hero.items.indexOf('REVIVE_FEATHER');
      hero.items.splice(idx, 1);
      fallen.hp = Math.round(fallen.maxHp * 0.65);
      fallen.poisonTicks = 0;
      fallen.aiState = 'EXPLORING';
      fallen.mental = clamp(fallen.mental + 30, 0, 100);
      addLog(state, hero.id, 'INSPECT', `🪶 蘇生の聖羽を使用！倒れていた${fallen.name}を戦線へ復活させた！！`);
      setAlert(state, `🪶 奇跡！${hero.name}の蘇生の聖羽で${fallen.name}が復活！`, 'GOLD', 5);
      return true;
    }
  }

  // 0.5. 集結の転移結晶: 遠くでSOSを出している仲間へ瞬間ワープして救援！
  if (!inCombat && hero.items.includes('WARP_CRYSTAL')) {
    const sosAlly = state.heroes.find(
      (h) => h.id !== hero.id && h.hp > 0 && h.isSos && manhattanDist(hero.position, h.position) >= 12
    );
    if (sosAlly) {
      const idx = hero.items.indexOf('WARP_CRYSTAL');
      hero.items.splice(idx, 1);
      hero.prevPosition = { ...hero.position };
      hero.position = { ...sosAlly.position };
      hero.moveTarget = null;
      hero.moveProgress = 0;
      hero.path = [];
      revealAroundHero(state, hero);
      addLog(state, hero.id, 'INSPECT', `🔮 転移結晶で${sosAlly.name}の元へ瞬間ワープ救援！！`);
      setAlert(state, `🔮 ${hero.name}が転移結晶で${sosAlly.name}のSOSへ瞬間急行！`, 'GOLD', 4.5);
      return true;
    }
  }

  // 0.8. 鬼神の秘薬: 強敵・災厄級との戦闘で自動服用！
  if (
    inCombat &&
    enemy &&
    (enemy.isStrong || enemy.isCalamity || enemy.isRareLoot) &&
    hero.powerDrinkUntil <= state.elapsedSec &&
    hero.items.includes('POWER_DRINK')
  ) {
    const idx = hero.items.indexOf('POWER_DRINK');
    hero.items.splice(idx, 1);
    hero.powerDrinkUntil = state.elapsedSec + 25;
    hero.lastCombatVisual = { actor: 'SKILL', amount: 0, label: '⚡鬼神の秘薬!', at: state.elapsedSec };
    addLog(state, hero.id, 'COMBAT', `⚡ 鬼神の秘薬を飲んだ！25秒間 攻防+45%＆超加速！！`);
    return true;
  }

  // 0.85. 反射の鏡護符: 強敵戦で12秒間70%軽減バリア！
  if (
    inCombat &&
    enemy &&
    (enemy.isStrong || enemy.isCalamity) &&
    hero.shieldUntil <= state.elapsedSec &&
    hero.items.includes('MIRROR_SHIELD')
  ) {
    const idx = hero.items.indexOf('MIRROR_SHIELD');
    hero.items.splice(idx, 1);
    hero.shieldUntil = state.elapsedSec + 12;
    hero.lastCombatVisual = { actor: 'SKILL', amount: 0, label: '🪞鏡バリア!', at: state.elapsedSec };
    addLog(state, hero.id, 'COMBAT', `🪞 反射の鏡護符を展開！12秒間 被ダメージ70%カット！！`);
    return true;
  }

  // 0.9. 浄化の聖水: 毒・弱気解除＋戦闘中の敵に聖なる大ダメージ！
  if (
    hero.items.includes('HOLY_WATER') &&
    ((inCombat && enemy && enemy.hp > 25) || hero.poisonTicks > 0 || hero.mental < 40)
  ) {
    const idx = hero.items.indexOf('HOLY_WATER');
    hero.items.splice(idx, 1);
    hero.poisonTicks = 0;
    hero.mental = clamp(hero.mental + 32, 0, 100);
    if (inCombat && enemy) {
      const dmg = 55 + Math.floor(Math.random() * 18);
      enemy.hp = Math.max(0, enemy.hp - dmg);
      hero.stats.damageDealt += dmg;
      hero.lastCombatVisual = { actor: 'SKILL', amount: dmg, label: '💧浄化の聖水!', at: state.elapsedSec, vfxKind: 'HOLY' };
      pushAttackEffect(state, 'HOLY', hero.position, enemy.position, dmg, true);
      addLog(state, hero.id, 'COMBAT', `💧 浄化の聖水を浴びせた！${enemy.name}に${dmg}ダメージ＆精神回復！`);
    } else {
      addLog(state, hero.id, 'INFO', `💧 浄化の聖水で毒と不安を清めた！`);
    }
    return true;
  }

  // 0.95. 竜血のエリクサー: ピンチ時または強敵戦でHP全回復＋30秒竜化バースト！
  if (
    hero.hp > 0 &&
    hero.items.includes('DRAGON_ELIXIR') &&
    (hero.hp <= hero.maxHp * 0.52 || (inCombat && enemy && (enemy.isStrong || enemy.isCalamity)))
  ) {
    const idx = hero.items.indexOf('DRAGON_ELIXIR');
    hero.items.splice(idx, 1);
    const heal = hero.maxHp - hero.hp;
    hero.hp = hero.maxHp;
    hero.poisonTicks = 0;
    hero.powerDrinkUntil = Math.max(hero.powerDrinkUntil, state.elapsedSec + 30);
    hero.mental = clamp(hero.mental + 28, 0, 100);
    hero.lastCombatVisual = { actor: 'HEAL', amount: heal, label: '🩸竜血バースト!', at: state.elapsedSec, vfxKind: 'HEAL' };
    pushAttackEffect(state, 'HEAL', hero.position, hero.position, heal, true);
    addLog(state, hero.id, 'INSPECT', `🩸 竜血のエリクサーを服用！HP全回復＆30秒間 竜化バースト！！`);
    return true;
  }

  // 1. 万能解毒薬: 毒状態なら即解毒！
  if (hero.hp > 0 && hero.poisonTicks > 0 && hero.items.includes('ANTIDOTE')) {
    const idx = hero.items.indexOf('ANTIDOTE');
    hero.items.splice(idx, 1);
    hero.poisonTicks = 0;
    const heal = Math.round(hero.maxHp * 0.22);
    hero.hp = Math.min(hero.maxHp, hero.hp + heal);
    hero.lastCombatVisual = { actor: 'HEAL', amount: heal, label: '💚解毒薬', at: state.elapsedSec };
    addLog(state, hero.id, 'INFO', `💚 万能解毒薬で猛毒を完治！（HP+${heal}）`);
    return true;
  }

  // 2. 女神の秘薬: ピンチ時にHP/MP/精神力を全回復！
  if (hero.hp > 0 && hero.hp <= hero.maxHp * 0.42 && hero.items.includes('MEGA_ELIXIR')) {
    const idx = hero.items.indexOf('MEGA_ELIXIR');
    hero.items.splice(idx, 1);
    const heal = hero.maxHp - hero.hp;
    hero.hp = hero.maxHp;
    hero.mp = hero.maxMp;
    hero.poisonTicks = 0;
    hero.mental = 100;
    hero.lastCombatVisual = { actor: 'HEAL', amount: heal, label: '🌟女神の秘薬', at: state.elapsedSec };
    addLog(state, hero.id, 'INSPECT', `🌟 女神の秘薬を使用！HP・MP・精神力が完全回復！！`);
    return true;
  }

  // 3. 生命のエリクサー
  if (hero.hp > 0 && hero.hp <= hero.maxHp * 0.45 && hero.items.includes('POTION')) {
    const idx = hero.items.indexOf('POTION');
    hero.items.splice(idx, 1);
    const heal = Math.round(hero.maxHp * 0.45);
    hero.hp = Math.min(hero.maxHp, hero.hp + heal);
    hero.mental = clamp(hero.mental + 8, 0, 100);
    hero.lastCombatVisual = { actor: 'HEAL', amount: heal, label: 'エリクサー', at: state.elapsedSec };
    addLog(state, hero.id, 'INFO', `🧪 生命のエリクサーを飲んだ！（HP+${heal}）`);
    return true;
  }

  if (
    inCombat &&
    enemy &&
    enemy.isStrong &&
    (hero.hp <= hero.maxHp * 0.34 || hero.mental < 26) &&
    hero.items.includes('SMOKE_BOMB')
  ) {
    const idx = hero.items.indexOf('SMOKE_BOMB');
    hero.items.splice(idx, 1);
    const escapePath = findPathKnownMazeBFS(state.maze, hero.position, state.startPos, 200);
    const dest = escapePath[Math.min(3, escapePath.length - 1)] ?? getWalkableNeighbors(state.maze, hero.position)[0];
    if (dest) {
      hero.prevPosition = { ...hero.position };
      hero.position = { ...dest };
      hero.moveTarget = null;
      hero.moveProgress = 0;
      hero.path = [];
      hero.aiState = 'RESTING';
      hero.restUntil = state.elapsedSec + 4.5;
      hero.retreatGraceUntil = state.elapsedSec + 2.4;
      if (enemy.canMove && !enemy.isMimic) {
        enemy.inCombat = false;
        enemy.pursuitHeroId = hero.id;
        enemy.pursuitUntil = state.elapsedSec + 11;
        enemy.moveCooldown = 1.6;
      }
      addLog(state, hero.id, 'INFO', '💨 煙玉で強敵から離脱！だが敵が煙の向こうから追ってくる気配がする！');
      if (hero.isSos) resolveRescue(state, hero, '煙玉での離脱');
      revealAroundHero(state, hero);
      return true;
    }
  }

  if (inCombat && enemy && enemy.hp > 20 && hero.items.includes('STAR_BOMB')) {
    const idx = hero.items.indexOf('STAR_BOMB');
    hero.items.splice(idx, 1);
    const dmg = 92 + Math.floor(Math.random() * 24);
    enemy.hp = Math.max(0, enemy.hp - dmg);
    hero.stats.damageDealt += dmg;
    hero.lastCombatVisual = { actor: 'SKILL', amount: dmg, label: '☄️星屑の魔導爆弾!!', at: state.elapsedSec, vfxKind: 'FIRE' };
    pushAttackEffect(state, 'FIRE', hero.position, enemy.position, dmg, true);
    addLog(state, hero.id, 'COMBAT', `☄️ ${enemy.name}に星屑の魔導爆弾が炸裂！！（${dmg}ダメージ！）`);
    return true;
  }

  if (inCombat && enemy && enemy.isStrong && enemy.hp > 20 && hero.items.includes('BOMB')) {
    const idx = hero.items.indexOf('BOMB');
    hero.items.splice(idx, 1);
    const dmg = 48 + Math.floor(Math.random() * 14);
    enemy.hp = Math.max(0, enemy.hp - dmg);
    hero.stats.damageDealt += dmg;
    hero.lastCombatVisual = { actor: 'SKILL', amount: dmg, label: '魔導爆弾！', at: state.elapsedSec, vfxKind: 'FIRE' };
    pushAttackEffect(state, 'FIRE', hero.position, enemy.position, dmg, true);
    addLog(state, hero.id, 'COMBAT', `💣 ${enemy.name}に魔導爆弾を投げつけた！（${dmg}ダメージ！）`);
    return true;
  }

  return false;
}

/**
 * 戦闘から離脱した勇者を敵が追いかけてきたときの自律反応AI：
 * 現在の勝算（HP・戦力・周囲の仲間）と各自の性格（好戦的・慎重派・目立ちたがり等）に応じて、
 * 「逃げる（別ルート／味方へ合流）」か「反転して迎え撃つ」かを自律的に決める！
 */
function handlePursuingEnemyReaction(state: GameState, hero: Hero): boolean {
  if (hero.hp <= 0 || hero.aiState === 'COMBAT' || hero.trappedUntil > state.elapsedSec) {
    return false;
  }
  if ((hero.pursuitDecisionUntil ?? 0) > state.elapsedSec) {
    return false;
  }

  const pursuer = state.enemies.find((e) => {
    if (e.hp <= 0 || !e.canMove || e.pursuitHeroId !== hero.id) return false;
    if ((e.pursuitUntil ?? 0) <= state.elapsedSec) return false;
    const d = manhattanDist(hero.position, e.position);
    if (d < 2 || d > 7) return false;
    return hasLineOfSight(state.maze.tiles, state.maze.width, hero.position, e.position);
  });

  if (!pursuer) return false;

  const alliesNear = getAlliesNearby(state, hero.position, 5, hero.id);
  const partyAtk = hero.atk + alliesNear.reduce((sum, a) => sum + a.atk * 0.85, 0);
  const partyHp = hero.hp + alliesNear.reduce((sum, a) => sum + a.hp * 0.75, 0);
  const heroTurnsToKill = pursuer.hp / Math.max(5, partyAtk - pursuer.def * 0.45);
  const enemyTurnsToKill = partyHp / Math.max(5, pursuer.atk - hero.def * 0.45);
  const winRatio = enemyTurnsToKill / Math.max(0.5, heroTurnsToKill);

  // 勝ち目がない場合は基本的に逃げる方が良いが、各自の性格によって反撃を選ぶこともある！
  const hpRatio = hero.hp / hero.maxHp;
  let fightProb =
    winRatio < 0.55 ? 0.08 : winRatio < 0.95 ? 0.34 : 0.68;

  if (hero.trait === 'AGGRESSIVE') fightProb += 0.36;
  else if (hero.trait === 'SHOW_OFF') {
    fightProb += 0.24 + (state.selectedHeroId === hero.id ? 0.14 : 0);
  } else if (hero.trait === 'TEAM_PLAYER') {
    fightProb += alliesNear.length >= 1 ? 0.22 : -0.14;
  } else if (hero.trait === 'CAUTIOUS') {
    fightProb -= 0.34;
  } else if (hero.trait === 'LOOT_LOVER') {
    fightProb -= 0.12;
  } else if (hero.trait === 'DIRECTION_BLIND') {
    fightProb += 0.08;
  }

  if (hpRatio <= 0.25) fightProb -= 0.26;
  else if (hpRatio >= 0.72) fightProb += 0.1;
  if (hero.mental < 35) fightProb -= 0.22;
  if (alliesNear.length >= 1) fightProb += 0.18;
  if (hero.rarity === 'SSR') fightProb += 0.1;
  if (hero.rarity === 'C') fightProb -= 0.08;

  hero.pursuitDecisionUntil = state.elapsedSec + 3.4;

  // === 反転して迎え撃つ！ ===
  if (Math.random() < clamp(fightProb, 0.03, 0.92)) {
    hero.restUntil = 0;
    hero.retreatGraceUntil = 0;
    hero.aiState = 'EXPLORING';
    hero.path = findPathKnownMazeBFS(state.maze, hero.position, pursuer.position, 500);
    hero.moveTarget = null;
    hero.moveProgress = 0;
    const msg =
      hero.trait === 'AGGRESSIVE'
        ? `🔥 しつこいぞ【${pursuer.name}】！追ってくるなら返り討ちにしてやる！！`
        : hero.trait === 'SHOW_OFF'
        ? `✨ 王様が見てる前で逃げられるか！【${pursuer.name}】、迎え撃ってやるぜ！！`
        : winRatio < 0.65
        ? `⚔️ 勝ち目は薄いが……覚悟を決めた！追ってきた【${pursuer.name}】と戦う！！`
        : `⚔️ 体制を立て直した！追ってきた【${pursuer.name}】を迎え撃つぞ！！`;
    addLog(state, hero.id, 'COMBAT', msg);
    return true;
  }

  // === 全力で逃げる！（味方へ合流 or 追跡者を避けた別ルートへ逃走） ===
  hero.restUntil = 0;
  hero.aiState = 'FLEEING';
  hero.moveTarget = null;
  hero.moveProgress = 0;
  const dangerZones = [pursuer.position];

  const nearestHealthyAlly = state.heroes
    .filter(
      (o) =>
        o.id !== hero.id &&
        o.hp > o.maxHp * 0.4 &&
        o.trappedUntil <= state.elapsedSec &&
        manhattanDist(o.position, hero.position) <= 34
    )
    .sort((a, b) => manhattanDist(hero.position, a.position) - manhattanDist(hero.position, b.position))[0];

  let fleePath: GridPos[] = [];
  if (nearestHealthyAlly && (hero.trait === 'TEAM_PLAYER' || winRatio < 0.6 || Math.random() < 0.55)) {
    fleePath = findPathKnownMazeBFS(
      state.maze,
      hero.position,
      nearestHealthyAlly.position,
      1800,
      dangerZones,
      3
    ).slice(0, 10);
  }
  if (fleePath.length < 2) {
    const awayDx = Math.sign(hero.position.x - pursuer.position.x);
    const awayDy = Math.sign(hero.position.y - pursuer.position.y);
    const otherPos = state.heroes
      .filter((o) => o.id !== hero.id && o.hp > 0)
      .map((o) => o.position);
    fleePath = findNearestUnvisitedPath(
      state.maze,
      hero.position,
      otherPos,
      { dx: awayDx || 1, dy: awayDy },
      3600,
      dangerZones,
      4
    ).slice(0, 10);
  }
  if (fleePath.length === 0) {
    const nbs = getWalkableNeighbors(state.maze, hero.position).sort(
      (a, b) => manhattanDist(b, pursuer.position) - manhattanDist(a, pursuer.position)
    );
    if (nbs.length > 0) fleePath = [nbs[0]];
  }

  hero.path = fleePath;

  if (winRatio < 0.55 && !hero.isSos) {
    triggerSos(state, hero, `強敵【${pursuer.name}】に追跡されている！`);
  }

  const fleeMsg =
    hero.trait === 'CAUTIOUS'
      ? `💨 まずい、【${pursuer.name}】が追ってきた！勝ち目がない、全力で撒くぞ！！`
      : nearestHealthyAlly && hero.trait === 'TEAM_PLAYER'
      ? `🏃 【${pursuer.name}】に追われてる！${nearestHealthyAlly.name}の元まで逃げて合流するぞ！！`
      : winRatio < 0.55
      ? `😱 勝ち目がないのに【${pursuer.name}】が追いかけてきた！！全力で逃げろーーっ！！`
      : `💨 うわっ、【${pursuer.name}】がまだ追ってくる！もう少し距離を取ろう！！`;
  addLog(state, hero.id, 'MENTAL_LOW', fleeMsg);
  return true;
}

/** 徘徊する敵キャラクターの移動＆追尾AI（戦闘離脱した勇者を壁越しに迂回追跡！） */
function tickEnemiesMovement(state: GameState, dt: number, tempoMult: number): void {
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || !enemy.canMove) continue;

    const isPursuing = Boolean(
      enemy.pursuitHeroId && (enemy.pursuitUntil ?? 0) > state.elapsedSec
    );
    if (enemy.pursuitHeroId && !isPursuing) {
      enemy.pursuitHeroId = null;
      enemy.pursuitUntil = 0;
    }

    // 戦闘中かチェック（追撃中の敵は逃走中ターゲットにも猶予後に追いつけば再エンゲージ！）
    const nearbyHero = state.heroes.find((h) => {
      if (h.hp <= 0 || h.trappedUntil > state.elapsedSec) return false;
      if (manhattanDist(h.position, enemy.position) > 1) return false;
      const isPursuitTarget = isPursuing && h.id === enemy.pursuitHeroId;
      if (h.aiState === 'FLEEING' && !isPursuitTarget) return false;
      if ((h.retreatGraceUntil ?? 0) > state.elapsedSec) return false;
      return true;
    });
    if (nearbyHero) {
      enemy.inCombat = true;
      enemy.moveTarget = null;
      enemy.moveProgress = 0;
      if (nearbyHero.id === enemy.pursuitHeroId) {
        enemy.pursuitHeroId = null;
        enemy.pursuitUntil = 0;
      }
      if (!enemy.encountered || nearbyHero.aiState === 'FLEEING' || nearbyHero.aiState === 'RESTING') {
        nearbyHero.aiState = 'COMBAT';
        nearbyHero.restUntil = 0;
        engageEnemyWithHero(state, nearbyHero, enemy);
      }
      continue;
    }
    enemy.inCombat = false;

    if (enemy.moveTarget) {
      const moveRate = isPursuing
        ? (enemy.tier >= 3 ? 0.64 : 0.56) * tempoMult
        : (enemy.tier >= 3 ? 0.5 : 0.42) * tempoMult;
      enemy.moveProgress += moveRate * dt;
      if (enemy.moveProgress >= 1) {
        enemy.position = { ...enemy.moveTarget };
        enemy.moveTarget = null;
        enemy.moveProgress = 0;
        enemy.moveCooldown = isPursuing
          ? 0.35 + Math.random() * 0.45
          : 0.7 + Math.random() * 1.1;

        // 敵が移動して勇者に接触したら遭遇バトル開始！
        const hitHero = state.heroes.find((h) => {
          if (h.hp <= 0 || h.trappedUntil > state.elapsedSec) return false;
          if (manhattanDist(h.position, enemy.position) > 1) return false;
          const isPursuitTarget = isPursuing && h.id === enemy.pursuitHeroId;
          if (h.aiState === 'FLEEING' && !isPursuitTarget) return false;
          if ((h.retreatGraceUntil ?? 0) > state.elapsedSec) return false;
          return true;
        });
        if (hitHero) {
          if (hitHero.id === enemy.pursuitHeroId) {
            enemy.pursuitHeroId = null;
            enemy.pursuitUntil = 0;
          }
          hitHero.aiState = 'COMBAT';
          hitHero.restUntil = 0;
          engageEnemyWithHero(state, hitHero, enemy);
        }
      }
      continue;
    }

    enemy.moveCooldown -= dt * tempoMult;
    if (enemy.moveCooldown > 0) continue;

    // === 戦闘離脱した勇者を壁を回り込んで執拗に追撃！ ===
    if (isPursuing && enemy.pursuitHeroId) {
      const target = state.heroes.find((h) => h.id === enemy.pursuitHeroId && h.hp > 0);
      if (!target || manhattanDist(enemy.position, target.position) > 16) {
        enemy.pursuitHeroId = null;
        enemy.pursuitUntil = 0;
      } else {
        const chasePath = findPathBFS(state.maze, enemy.position, target.position, 900);
        if (chasePath.length > 0 && !samePos(chasePath[0], state.demonLordPos)) {
          enemy.moveTarget = chasePath[0];
          continue;
        }
      }
    }

    const neighbors = getWalkableNeighbors(state.maze, enemy.position).filter(
      (p) => !samePos(p, state.demonLordPos) && manhattanDist(p, state.startPos) >= 4
    );
    if (neighbors.length === 0) {
      enemy.moveCooldown = 2;
      continue;
    }

    // 視線の通る5マス以内に勇者がいれば追尾！
    const chaseTarget = state.heroes
      .filter(
        (h) =>
          h.hp > 0 &&
          h.aiState !== 'FLEEING' &&
          manhattanDist(h.position, enemy.position) <= 5 &&
          hasLineOfSight(state.maze.tiles, state.maze.width, enemy.position, h.position)
      )
      .sort(
        (a, b) =>
          manhattanDist(a.position, enemy.position) -
          manhattanDist(b.position, enemy.position)
      )[0];

    if (chaseTarget) {
      neighbors.sort(
        (a, b) =>
          manhattanDist(a, chaseTarget.position) - manhattanDist(b, chaseTarget.position)
      );
      enemy.moveTarget = neighbors[0];
    } else {
      // 通常パトロール（homePos から半径6マス以内でランダム巡回）
      const patrolPool = neighbors.filter((p) => manhattanDist(p, enemy.homePos) <= 6);
      enemy.moveTarget = pickRandom(patrolPool.length > 0 ? patrolPool : neighbors);
    }
  }
}

/** 複数人共闘対応の戦闘ティック（敵から距離3マス以内の仲間・班メンバーが全員参戦！） */
function tickCombatForEnemy(state: GameState, enemy: EnemyEntity, dt: number, tempoMult: number): void {
  if (enemy.hp <= 0) return;

  const engagedClose = state.heroes.some(
    (h) =>
      h.hp > 0 &&
      manhattanDist(h.position, enemy.position) <= 1 &&
      h.trappedUntil <= state.elapsedSec &&
      h.aiState !== 'FLEEING'
  );
  if (!engagedClose) {
    enemy.inCombat = false;
    return;
  }
  enemy.inCombat = true;

  const fighters = state.heroes.filter(
    (h) =>
      h.hp > 0 &&
      manhattanDist(h.position, enemy.position) <= 3 &&
      h.trappedUntil <= state.elapsedSec &&
      h.aiState !== 'FLEEING'
  );
  if (fighters.length === 0) return;

  const knightPresent = fighters.find(
    (h) => (h.jobId === 'KNIGHT' || h.jobId === 'PALADIN') && h.hp > h.maxHp * 0.25
  );

  for (const hero of fighters) {
    hero.aiState = 'COMBAT';
    hero.moveTarget = null;
    hero.moveProgress = 0;
    hero.actionCooldown -= dt * tempoMult;
    if (hero.actionCooldown > 0) continue;

    if (tryAutoUseItems(state, hero, true, enemy)) {
      hero.actionCooldown = 1.1;
      if (enemy.hp <= 0) break;
      continue;
    }

    // 自律戦闘離脱判断
    const hpRatio = hero.hp / hero.maxHp;
    const isSquishy =
      hero.jobId === 'MAGE' ||
      hero.jobId === 'PRIEST' ||
      hero.jobId === 'SCHOLAR' ||
      hero.jobId === 'BARD' ||
      hero.jobId === 'THIEF';
    const baseRetreatHp = isSquishy ? 0.45 : 0.32;
    const traitAdj =
      hero.trait === 'CAUTIOUS' ? 0.12 : hero.trait === 'AGGRESSIVE' ? -0.1 : 0;
    const mentalAdj = hero.mental < 35 ? 0.14 : 0;
    const soloStrongThreat = enemy.isStrong && fighters.length === 1 && hpRatio < 0.6;
    const retreatThreshold = clamp(baseRetreatHp + traitAdj + mentalAdj, 0.2, 0.68);

    const backupIncoming = state.heroes.some(
      (other) => other.hp > 0 && other.assistingHeroId === hero.id
    );
    if (hpRatio <= retreatThreshold || soloStrongThreat || (hero.mental < 26 && Math.random() < 0.35)) {
      const retreatProb =
        (hpRatio <= 0.24 ? 0.56 : 0.32) +
        (soloStrongThreat ? 0.14 : 0) +
        (fighters.length >= 2 ? -0.25 : 0) +
        (backupIncoming && hpRatio > 0.34 ? -0.24 : 0) +
        (hero.trait === 'CAUTIOUS' ? 0.15 : 0) +
        (hero.trait === 'AGGRESSIVE' ? -0.14 : 0);

      if (Math.random() < clamp(retreatProb, 0.1, 0.72)) {
        const escapeSuccess =
          hero.jobId === 'NINJA'
            ? 0.96
            : (hero.jobId === 'THIEF'
                ? 0.82
                : hero.jobId === 'KNIGHT' || hero.jobId === 'WARRIOR'
                ? 0.55
                : 0.66) - (enemy.isStrong ? 0.18 : 0);

        const escapePath = findPathKnownMazeBFS(
          state.maze,
          hero.position,
          state.startPos,
          300,
          [enemy.position],
          2
        );
        const retreatDest =
          escapePath[Math.min(4, escapePath.length - 1)] ??
          getWalkableNeighbors(state.maze, hero.position).sort(
            (a, b) => manhattanDist(b, enemy.position) - manhattanDist(a, enemy.position)
          )[0];

        if (retreatDest && Math.random() < escapeSuccess) {
          hero.prevPosition = { ...hero.position };
          hero.position = { ...retreatDest };
          hero.moveTarget = null;
          hero.moveProgress = 0;
          hero.path = [];
          hero.aiState = 'RESTING';
          hero.restUntil = state.elapsedSec + 4.0;
          hero.retreatGraceUntil = state.elapsedSec + 2.0;
          hero.pursuitDecisionUntil = state.elapsedSec + 1.0;
          hero.actionCooldown = 1.6;
          // 戦闘離脱された敵が勇者を追いかけてくる！（ミミック以外）
          if (enemy.canMove && !enemy.isMimic) {
            enemy.inCombat = false;
            enemy.pursuitHeroId = hero.id;
            enemy.pursuitUntil = state.elapsedSec + (enemy.isStrong ? 18 : 13);
            enemy.moveCooldown = 0.65;
          }
          addLog(
            state,
            hero.id,
            hero.mental < 38 ? 'MENTAL_LOW' : 'INFO',
            enemy.canMove && !enemy.isMimic
              ? `🏃 一旦${enemy.name}から離脱！……まずい、あいつこっちを追いかけてくるぞ！`
              : `🏃 ピンチと判断！${enemy.name}から離脱して休憩・体力回復に入る！`
          );
          if (hero.isSos) {
            hero.isSos = false;
            hero.sosReason = null;
          }
          revealAroundHero(state, hero);
          continue;
        } else {
          hero.aiState = 'FLEEING';
          hero.actionCooldown = 1.8;
          addLog(state, hero.id, 'SOS', `💦 逃げようとしたが${enemy.name}に回り込まれた！`);
          triggerSos(state, hero, `${enemy.name}から離脱失敗`);
          continue;
        }
      }
    }

    // 僧侶・聖騎士・戦乙女の回復
    if ((hero.jobId === 'PRIEST' || hero.jobId === 'PALADIN' || hero.jobId === 'VALKYRIE') && hero.mp > 0) {
      const wounded = [...fighters]
        .filter((f) => f.hp < f.maxHp * 0.7 || f.poisonTicks > 0)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (wounded) {
        hero.mp -= 1;
        const heal = 32 + Math.floor(Math.random() * 10);
        wounded.hp = Math.min(wounded.maxHp, wounded.hp + heal);
        wounded.poisonTicks = 0;
        wounded.mental = clamp(wounded.mental + 10, 0, 100);
        hero.actionCooldown = 1.9;
        hero.lastCombatVisual = { actor: 'HEAL', amount: heal, label: `ヒール→${wounded.name}`, at: state.elapsedSec, vfxKind: 'HEAL' };
        pushAttackEffect(state, 'HEAL', hero.position, wounded.position, heal, false);
        addLog(state, hero.id, 'COMBAT', `✨ ${wounded.name}を回復！（HP+${heal}）`);
        continue;
      }
    }

    // ポンコツ無能キャラ(C/Nランク)のズッコケ・ミス判定！（超有能SSRとの強烈な格差！）
    const clumsyChance = RARITY_META[hero.rarity].clumsyMissChance;
    if (clumsyChance > 0 && Math.random() < clumsyChance) {
      hero.actionCooldown = 1.9;
      hero.lastCombatVisual = { actor: 'HERO', amount: 0, label: '🤡 ポンコツミス!', at: state.elapsedSec };
      addLog(
        state,
        hero.id,
        'MENTAL_LOW',
        `🤡 【${hero.talentTitle}】武器を落として盛大にズッコケた！(MISS)`
      );
      continue;
    }

    // 攻撃処理
    let dmgMult = 1.0;
    let skillLabel = fighters.length >= 2 ? '連携攻撃' : '攻撃';
    let isSkill = false;

    if (hero.rarity === 'SSR' && Math.random() < 0.28) {
      dmgMult *= 1.45;
      skillLabel = `🌟 神童の秘技！`;
      isSkill = true;
    }

    if ((hero.jobId === 'MAGE' || hero.jobId === 'SAGE') && hero.mp > 0) {
      hero.mp -= 1;
      dmgMult = hero.jobId === 'MAGE' ? 1.65 : 1.38;
      skillLabel = hero.jobId === 'MAGE' ? 'フレイムバースト！' : 'アークボルト！';
      isSkill = true;
    } else if (hero.jobId === 'SUMMONER' && hero.mp > 0) {
      hero.mp -= 1;
      dmgMult = fighters.length === 1 ? 1.72 : 1.5;
      hero.shieldUntil = Math.max(hero.shieldUntil, state.elapsedSec + 3.2);
      skillLabel = '🐉 精霊召喚・蒼炎撃！';
      isSkill = true;
    } else if (hero.jobId === 'MARTIAL_ARTIST' && Math.random() < 0.36) {
      dmgMult = 1.85;
      skillLabel = '🥊 怒涛の連撃拳！！';
      isSkill = true;
    } else if (hero.jobId === 'HUNTER' && Math.random() < 0.34) {
      dmgMult = 1.55;
      skillLabel = '🏹 急所貫通矢！';
      isSkill = true;
    } else if (hero.jobId === 'NINJA' && Math.random() < 0.32) {
      dmgMult = 1.5;
      skillLabel = '🥷 影分身・手裏剣乱舞！';
      isSkill = true;
    } else if (hero.jobId === 'FORTUNE_TELLER' && hero.mp > 0 && Math.random() < 0.45) {
      hero.mp -= 1;
      dmgMult = 1.42;
      hero.mental = clamp(hero.mental + 8, 0, 100);
      skillLabel = '🌙 アルカナ・スターダスト！';
      isSkill = true;
    } else if (hero.jobId === 'PALADIN' && Math.random() < 0.35) {
      dmgMult = 1.5;
      hero.mental = clamp(hero.mental + 6, 0, 100);
      skillLabel = '⚜️ 聖剣ホーリーセイバー！';
      isSkill = true;
    } else if (hero.jobId === 'DARK_KNIGHT' && Math.random() < 0.4) {
      dmgMult = 1.65;
      skillLabel = '🖤 暗黒剣ソウルイーター！';
      isSkill = true;
    } else if (hero.jobId === 'DRAGOON' && Math.random() < 0.38) {
      dmgMult = 1.75;
      skillLabel = '🐉 竜槍ハイジャンプ！！';
      isSkill = true;
    } else if (hero.jobId === 'SAMURAI' && Math.random() < 0.38) {
      dmgMult = 2.1;
      skillLabel = '⚔️ 居合・明鏡一閃！！';
      isSkill = true;
    } else if (hero.jobId === 'NECROMANCER' && hero.mp > 0) {
      hero.mp -= 1;
      dmgMult = 1.62;
      skillLabel = '💀 禁呪デスボルト！';
      isSkill = true;
    } else if (hero.jobId === 'ALCHEMIST' && Math.random() < 0.38) {
      dmgMult = 1.55;
      skillLabel = '⚗️ 特製ブレイズ爆弾！';
      isSkill = true;
    } else if (hero.jobId === 'ENGINEER' && Math.random() < 0.42) {
      dmgMult = 1.65;
      skillLabel = '🔧 魔導キャノン砲撃！';
      isSkill = true;
    } else if (hero.jobId === 'DANCER' && Math.random() < 0.35) {
      dmgMult = 1.42;
      fighters.forEach((f) => {
        f.bardBuffUntil = Math.max(f.bardBuffUntil, state.elapsedSec + 5);
        f.mental = clamp(f.mental + 6, 0, 100);
      });
      skillLabel = '💃 剣の舞・テンペスト！';
      isSkill = true;
    } else if (hero.jobId === 'VALKYRIE' && Math.random() < 0.4) {
      dmgMult = 1.72;
      skillLabel = '🪽 聖槍・ヴァルキリースピア！';
      isSkill = true;
    } else if (hero.jobId === 'CHRONOMANCER' && hero.mp > 0) {
      hero.mp -= 1;
      dmgMult = 1.58;
      fighters.forEach((f) => {
        f.bardBuffUntil = Math.max(f.bardBuffUntil, state.elapsedSec + 6);
      });
      skillLabel = '⏳ 時空凍裂・クロノフリーズ！';
      isSkill = true;
    } else if (hero.jobId === 'GUNNER' && Math.random() < 0.44) {
      dmgMult = 1.8;
      skillLabel = '🔫 雷撃魔導弾・レールショット！';
      isSkill = true;
    } else if (hero.jobId === 'BEASTMASTER' && Math.random() < 0.42) {
      dmgMult = 1.66;
      skillLabel = '🐾 魔獣連携ファングコンボ！';
      isSkill = true;
    } else if (hero.jobId === 'RUNE_KNIGHT' && Math.random() < 0.4) {
      dmgMult = 1.68;
      hero.shieldUntil = Math.max(hero.shieldUntil, state.elapsedSec + 3.5);
      skillLabel = '🔷 雷炎ルーンブレイド！';
      isSkill = true;
    } else if (hero.jobId === 'ASTROLOGER' && hero.mp > 0) {
      hero.mp -= 1;
      dmgMult = 1.62;
      state.compassActiveUntil = Math.max(state.compassActiveUntil, state.elapsedSec + 20);
      skillLabel = '🌌 星光メテオバースト！';
      isSkill = true;
    }

    if (hero.jobId === 'JESTER') {
      const r = Math.random();
      if (r < 0.15) {
        dmgMult = 3.0;
        skillLabel = '🃏 奇跡の会心！！';
        isSkill = true;
      } else if (r > 0.8) {
        hero.actionCooldown = 1.6;
        hero.lastCombatVisual = { actor: 'HERO', amount: 0, label: 'すべった!(MISS)', at: state.elapsedSec };
        addLog(state, hero.id, 'COMBAT', '🃏 派手にすべって攻撃を外した！');
        continue;
      }
    }

    if (fighters.length >= 2) dmgMult *= 1.2;
    const isEncouraged = hero.encourageUntil > state.elapsedSec;
    const hasPowerDrink = hero.powerDrinkUntil > state.elapsedSec;
    if (isEncouraged) dmgMult *= 1.35;
    if (hasPowerDrink) dmgMult *= 1.45;
    if (hero.bardBuffUntil > state.elapsedSec) dmgMult *= 1.2;
    if (hero.trait === 'SHOW_OFF' && state.selectedHeroId === hero.id) dmgMult *= 1.15;
    if (enemy.exposedWeakness) dmgMult *= 1.3;
    if (hero.mental < 35) dmgMult *= 0.82;

    const dmg = Math.max(4, Math.round(hero.atk * dmgMult - enemy.def * 0.45 + (Math.random() * 6 - 3)));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    hero.stats.damageDealt += dmg;
    if (hero.lifestealPct > 0 && dmg > 0) {
      const vampHeal = Math.max(2, Math.round(dmg * hero.lifestealPct));
      hero.hp = Math.min(hero.maxHp, hero.hp + vampHeal);
    }
    hero.actionCooldown = 1.8 / (hero.speed * (isEncouraged ? 1.2 : 1.0) * (hasPowerDrink ? 1.2 : 1.0));
    const vfxKind = resolveHeroVfxKind(hero.jobId, isSkill);
    hero.lastCombatVisual = {
      actor: isSkill ? 'SKILL' : 'HERO',
      amount: dmg,
      label: skillLabel,
      at: state.elapsedSec,
      vfxKind,
    };
    pushAttackEffect(state, vfxKind, hero.position, enemy.position, dmg, isSkill);

    if (isSkill || Math.random() < 0.35) {
      addLog(state, hero.id, 'COMBAT', `${hero.emoji} ${enemy.name}に${skillLabel}（${dmg}ダメージ）`);
    }

    if (enemy.hp <= 0) break;
  }

  // 撃破判定
  if (enemy.hp <= 0) {
    enemy.inCombat = false;
    const isStrong = enemy.isStrong;
    const expReward = enemy.isRareLoot
      ? 280
      : enemy.isCalamity
      ? 340
      : enemy.tier * 34 + (isStrong ? 36 : 16);
    fighters.forEach((f) => {
      f.stats.enemiesDefeated += 1;
      f.aiState = 'EXPLORING';
      f.assistingHeroId = null;
      f.mental = clamp(f.mental + (isStrong || enemy.isRareLoot ? 18 : 6), 0, 100);
      // 死霊術師：敵を倒すほど魂を吸収して永続強化！
      if (f.jobId === 'NECROMANCER') {
        f.atk += 2;
        f.maxHp += 8;
        f.hp = Math.min(f.maxHp, f.hp + 10);
      }
      gainHeroExp(state, f, expReward);
      if (f.isSos) {
        const rescuers = fighters.filter((o) => o.id !== f.id);
        if (rescuers.length > 0) {
          gainHeroExp(state, rescuers[0], 35);
          resolveRescue(state, f, `${rescuers[0].name}との共闘撃破`);
        } else {
          f.isSos = false;
          f.sosReason = null;
        }
      }
    });
    const victor = fighters[0];
    if (enemy.isRareLoot) {
      addLog(
        state,
        victor.id,
        'INSPECT',
        `✨ 大金星!! 激レア敵【${enemy.name}】を撃破！大量EXP(${expReward})＆超レア伝説装備を獲得!!`
      );
      setAlert(state, `✨ 激レア討伐！${victor.name}が超レア伝説装備をドロップ！`, 'GOLD', 5.5);
      grantTreasureOrDrop(state, victor, true, true);
      if (enemy.spriteId === 'crystal_fairy' || enemy.spriteId === 'rainbow_carbuncle') {
        state.heroes.forEach((h) => {
          if (h.hp > 0) {
            h.hp = h.maxHp;
            h.mp = h.maxMp;
            h.mental = 100;
            if (enemy.spriteId === 'rainbow_carbuncle') {
              h.encourageUntil = Math.max(h.encourageUntil, state.elapsedSec + 25);
            }
          }
        });
        setAlert(
          state,
          enemy.spriteId === 'rainbow_carbuncle'
            ? '🌈 虹色カーバンクルの奇跡！全員全回復＋25秒間全ステ強化＋超レア装備！'
            : '💎 クリスタル妖精の祝福！生存勇者全員が全回復＋超レア装備！',
          'GOLD',
          5.5
        );
      }
    } else if (enemy.isCalamity) {
      addLog(
        state,
        victor.id,
        'INSPECT',
        `☠️ 伝説的偉業!! 災厄級【${enemy.name}】を討伐！！超レア伝説装備×2を獲得!!`
      );
      setAlert(state, `☠️ 災厄級撃破！${victor.name}たちが伝説装備×2を奪取！`, 'GOLD', 6);
      grantTreasureOrDrop(state, victor, true, true);
      grantTreasureOrDrop(state, fighters[1] ?? victor, true, true);
    } else {
      addLog(
        state,
        victor.id,
        'COMBAT',
        fighters.length >= 2
          ? `🎉 ${fighters.length}人で力を合わせて${enemy.name}を撃破！`
          : `🎉 ${enemy.name}を撃破！${pickDialogue(victor.jobId, 'COMBAT_WIN')}`
      );
      if (isStrong || enemy.tier >= 3) {
        grantTreasureOrDrop(state, victor, true);
      } else if (enemy.tier >= 1 && Math.random() < 0.24) {
        grantTreasureOrDrop(state, victor, false);
      } else if (enemy.tier === 0 && Math.random() < 0.16) {
        giveItemToHero(state, victor, randomLootItem(false));
      }
    }
    return;
  }

  // レアお宝モンスターは攻撃反撃の代わりに一定確率で逃走しようとする！
  enemy.attackCooldown -= dt * tempoMult;
  if (enemy.attackCooldown <= 0) {
    if (enemy.isRareLoot && Math.random() < 0.22) {
      const fleeDest = getWalkableNeighbors(state.maze, enemy.position)[0];
      if (fleeDest) {
        enemy.inCombat = false;
        enemy.hp = 0; // 迷宮の闇へ逃げ去った
        fighters.forEach((f) => {
          f.aiState = 'EXPLORING';
        });
        addLog(state, fighters[0].id, 'INFO', `💨 ああっ！激レア敵【${enemy.name}】がすごい速さで逃げ出してしまった！`);
        setAlert(state, `💨 ${enemy.name}に逃げられてしまった！`, 'INFO', 3.5);
        return;
      }
    }
    enemy.attackCooldown = enemy.isCalamity ? 1.8 : enemy.isStrong ? 2.15 : 2.35;
    // 並び順で前衛(先頭側)ほどターゲットになりやすい（並び順の戦略的意味！）
    const weightedPool: Hero[] = [];
    fighters.forEach((f) => {
      const slotIdx = state.heroes.findIndex((h) => h.id === f.id);
      const weight = slotIdx <= 1 ? 3 : slotIdx <= 3 ? 2 : 1;
      for (let w = 0; w < weight; w++) weightedPool.push(f);
    });
    let target = pickRandom(weightedPool.length > 0 ? weightedPool : fighters);
    let covered = false;
    if (knightPresent && target.id !== knightPresent.id && Math.random() < 0.65) {
      target = knightPresent;
      covered = true;
    }

    const isNormal = state.mapPattern === 'NORMAL';
    const lvT = Math.pow((Math.max(1, state.dungeonLevel) - 1) / 9, 1.35);
    const soloPenalty = isNormal ? 0.96 + 0.24 * lvT : 1.16 + 0.36 * lvT;
    const defFactor =
      (target.shieldUntil > state.elapsedSec ? 0.3 : 1.0) *
      (fighters.length >= 2 ? 0.74 : soloPenalty);
    const effDef =
      target.encourageUntil > state.elapsedSec ? Math.round(target.def * 1.35) : target.def;
    const enemyAtkMult = isNormal ? 0.84 + 0.32 * lvT : 1.06 + 0.44 * lvT;
    const dmg = Math.max(
      4,
      Math.round((enemy.atk * enemyAtkMult - effDef * 0.5 + (Math.random() * 6 - 2)) * defFactor)
    );
    target.hp = Math.max(0, target.hp - dmg);
    target.mental = clamp(target.mental - (enemy.isStrong ? 5 : 2), 0, 100);
    const enemyVfx = resolveEnemyVfxKind(enemy.spriteId);
    target.lastCombatVisual = {
      actor: 'ENEMY',
      amount: dmg,
      label: covered ? '🛡️ かばった！' : `${enemy.name}の攻撃`,
      at: state.elapsedSec,
      vfxKind: enemyVfx,
    };
    pushAttackEffect(state, enemyVfx, enemy.position, target.position, dmg, enemy.isStrong);

    if (covered) {
      addLog(state, target.id, 'COMBAT', `🛡️ 仲間をかばった！（HP-${dmg}）`);
    } else if (dmg >= 14 || target.hp <= target.maxHp * 0.42) {
      addLog(state, target.id, 'COMBAT', `💢 ${enemy.name}の反撃！HP-${dmg}（残${target.hp}）`);
    }

    // 毒系モンスターの攻撃で毒付与 / サキュバスの魅了で精神力低下
    if (
      (enemy.spriteId === 'spider' ||
        enemy.spriteId === 'slime' ||
        enemy.spriteId === 'hydra' ||
        enemy.spriteId === 'medusa' ||
        enemy.spriteId === 'chimera') &&
      Math.random() < 0.35
    ) {
      target.poisonTicks = Math.max(target.poisonTicks, 7);
    }
    if (enemy.spriteId === 'succubus' && Math.random() < 0.45) {
      target.mental = clamp(target.mental - 10, 0, 100);
      addLog(state, target.id, 'MENTAL_LOW', `💋 サキュバスの魅了で気が揺らいだ…！（精神力低下）`);
    }

    if (target.hp <= 0) {
      if (checkPhoenixRevive(state, target)) {
        return;
      }
      target.aiState = 'DEAD';
      target.isSos = false;
      target.assistingHeroId = null;
      addLog(state, target.id, 'SOS', `💀 ${target.name}は力尽きて倒れた……！`);
      setAlert(state, `💀 ${target.name}が戦闘不能になった！`, 'SOS', 5);
      state.heroes.forEach((h) => {
        if (h.hp > 0) h.mental = clamp(h.mental - 13, 0, 100);
      });
    } else if (
      (enemy.isStrong && target.hp <= target.maxHp * 0.45) ||
      target.hp <= target.maxHp * 0.3
    ) {
      triggerSos(state, target, `${enemy.name}戦で瀕死`);
    }
  }
}

export function enterBossBattle(
  state: GameState,
  discoveredByHeroId: string | null,
  timedOut: boolean
): void {
  if (state.phase === 'BOSS_BATTLE' || state.phase === 'RESULT') return;
  state.phase = 'BOSS_BATTLE';
  state.mapOverlayOpen = false;
  state.regroupSelecting = false;
  state.rallyActive = false;
  recordSeenEnemy(state, 'demon_lord');

  const bossIdx = tileIdx(state.demonLordPos.x, state.demonLordPos.y, state.maze.width);
  state.maze.seen[bossIdx] = SEEN_VISITED;
  state.maze.renderVersion += 1;

  const survivors = state.heroes.filter((h) => h.hp > 0);
  survivors.forEach((h) => {
    h.position = { ...state.demonLordPos };
    h.moveTarget = null;
    h.moveProgress = 0;
    h.path = [];
    h.trappedUntil = 0;
    h.isSos = false;
    h.sosReason = null;
    h.assistingHeroId = null;
    h.isRallied = false;
    h.aiState = 'COMBAT';
    h.actionCooldown = 0.6 + Math.random() * 0.8;
    h.mental = clamp(h.mental + 18, 0, 100);
    addLog(state, h.id, 'OMEN', pickDialogue(h.jobId, 'BOSS_START'));
  });

  // 完全オート魔王戦：幅広い難易度カーブ（ノーマルLv.10 ≈ 10%級、ハードLv.10 ≈ 1%級の超激戦！最終形態暴走中は絶望級）
  const { bossMaxHp, bossAtk, bossDef } = computeDemonLordCombatStats(
    state.mapPattern,
    state.dungeonLevel,
    state.demonLordPower
  );
  const totalEquipsCount = state.heroes.reduce((acc, h) => acc + h.equips.length, 0);
  const formIdx = Math.min(4, Math.max(0, state.demonLordAwakening - 1));
  const formTag = `【${DEMON_LORD_FORM_NAMES[formIdx]}】`;

  const bossBattle: BossBattleState = {
    bossName:
      state.dungeonLevel > 1
        ? `Lv.${state.dungeonLevel} ${formTag}ヴァルゴス`
        : `${formTag}魔王ヴァルゴス`,
    bossEmoji: '😈',
    bossHp: bossMaxHp,
    bossMaxHp,
    bossAtk,
    bossDef,
    bossPhase: 1,
    bossActionCooldown: 2.0,
    chargeWarning: null,
    discoveredByHeroId,
    timedOut,
    ancientBlessingStacks: state.ancientBlessingStacks,
    totalEquipsCount,
    visualEvents: [
      {
        id: makeLogId(),
        actorName: 'システム',
        actorEmoji: '👑',
        isBoss: false,
        text: timedOut
          ? '制限時間超過！完全覚醒した魔王の前に生存者全員が自動集結！完全オート決戦開始！'
          : `${state.heroes.find((h) => h.id === discoveredByHeroId)?.name ?? '勇者'}が迷宮最奥で魔王を発見！全員集結・完全オート決戦開始！`,
        damage: 0,
        at: state.elapsedSec,
      },
    ],
    battleElapsedSec: 0,
  };
  state.bossBattle = bossBattle;
}

function tickBossBattle(state: GameState, dt: number): void {
  const boss = state.bossBattle;
  if (!boss) return;

  boss.battleElapsedSec += dt;
  const survivors = state.heroes.filter((h) => h.hp > 0);
  if (survivors.length === 0) {
    finishGame(state, false);
    return;
  }

  const pushVisual = (ev: Omit<BossBattleVisual, 'id' | 'at'>) => {
    boss.visualEvents.unshift({ ...ev, id: makeLogId(), at: state.elapsedSec });
    if (boss.visualEvents.length > 10) boss.visualEvents.pop();
  };

  if (survivors.some((h) => h.jobId === 'BARD')) {
    survivors.forEach((h) => {
      h.mental = clamp(h.mental + 2.2 * dt, 0, 100);
      h.bardBuffUntil = Math.max(h.bardBuffUntil, state.elapsedSec + 2);
    });
  }

  const blessingMult = 1 + boss.ancientBlessingStacks * 0.1;

  for (const hero of survivors) {
    hero.actionCooldown -= dt;
    if (hero.actionCooldown > 0) continue;

    if (hero.hp <= hero.maxHp * 0.5 && hero.items.includes('MEGA_ELIXIR')) {
      const idx = hero.items.indexOf('MEGA_ELIXIR');
      hero.items.splice(idx, 1);
      const heal = Math.round(hero.maxHp * 0.85);
      hero.hp = Math.min(hero.maxHp, hero.hp + heal);
      hero.poisonTicks = 0;
      hero.mental = clamp(hero.mental + 35, 0, 100);
      hero.actionCooldown = 1.1;
      pushVisual({
        actorName: hero.name,
        actorEmoji: '✨',
        isBoss: false,
        text: `${hero.name}が極上エリクサーで完全回復！`,
        damage: heal,
        isHeal: true,
      });
      continue;
    }

    if (hero.hp <= hero.maxHp * 0.45 && hero.items.includes('POTION')) {
      const idx = hero.items.indexOf('POTION');
      hero.items.splice(idx, 1);
      const heal = Math.round(hero.maxHp * 0.48);
      hero.hp = Math.min(hero.maxHp, hero.hp + heal);
      hero.actionCooldown = 1.2;
      pushVisual({
        actorName: hero.name,
        actorEmoji: '🧪',
        isBoss: false,
        text: `${hero.name}がエリクサーで回復！`,
        damage: heal,
        isHeal: true,
      });
      continue;
    }

    if (hero.items.includes('STAR_BOMB')) {
      const idx = hero.items.indexOf('STAR_BOMB');
      hero.items.splice(idx, 1);
      const dmg = Math.round(108 * blessingMult);
      boss.bossHp = Math.max(0, boss.bossHp - dmg);
      hero.stats.damageDealt += dmg;
      hero.actionCooldown = 1.3;
      pushVisual({
        actorName: hero.name,
        actorEmoji: '☄️',
        isBoss: false,
        text: `${hero.name}の星屑の魔導爆弾が魔王を直撃！！`,
        damage: dmg,
        isCrit: true,
        vfxKind: 'FIRE',
      });
      if (boss.bossHp <= 0) break;
      continue;
    }

    if (hero.items.includes('BOMB')) {
      const idx = hero.items.indexOf('BOMB');
      hero.items.splice(idx, 1);
      const dmg = Math.round(58 * blessingMult);
      boss.bossHp = Math.max(0, boss.bossHp - dmg);
      hero.stats.damageDealt += dmg;
      hero.actionCooldown = 1.4;
      pushVisual({
        actorName: hero.name,
        actorEmoji: '💣',
        isBoss: false,
        text: `${hero.name}の魔導爆弾が魔王に直撃！`,
        damage: dmg,
        isCrit: true,
        vfxKind: 'FIRE',
      });
      if (boss.bossHp <= 0) break;
      continue;
    }

    if ((hero.jobId === 'PRIEST' || hero.jobId === 'VALKYRIE') && hero.mp > 0) {
      const injured = [...survivors].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (injured && injured.hp < injured.maxHp * 0.72) {
        hero.mp -= 1;
        const heal = Math.round((34 + Math.random() * 10) * blessingMult);
        injured.hp = Math.min(injured.maxHp, injured.hp + heal);
        injured.mental = clamp(injured.mental + 10, 0, 100);
        hero.actionCooldown = 2.0;
        pushVisual({
          actorName: hero.name,
          actorEmoji: '✨',
          isBoss: false,
          text: `${hero.name}が${injured.name}を癒やした！`,
          damage: heal,
          isHeal: true,
          vfxKind: 'HEAL',
        });
        continue;
      }
    }

    let mult = blessingMult;
    let isCrit = false;
    if (hero.jobId === 'HERO') {
      mult *= 1.5;
      isCrit = true;
    } else if (hero.jobId === 'PALADIN') {
      mult *= 1.3;
      isCrit = true;
    } else if (hero.jobId === 'SAMURAI' && Math.random() < 0.42) {
      mult *= 2.1;
      isCrit = true;
    } else if (hero.jobId === 'DRAGOON' && Math.random() < 0.42) {
      mult *= 1.75;
      isCrit = true;
    } else if (hero.jobId === 'DARK_KNIGHT' && Math.random() < 0.42) {
      mult *= 1.65;
      isCrit = true;
    } else if (hero.jobId === 'ENGINEER' && Math.random() < 0.4) {
      mult *= 1.6;
      isCrit = true;
    } else if (hero.jobId === 'NECROMANCER' && hero.mp > 0) {
      hero.mp -= 1;
      mult *= 1.65;
      isCrit = true;
    } else if (hero.jobId === 'ALCHEMIST' && Math.random() < 0.35) {
      mult *= 1.55;
      isCrit = true;
    } else if (hero.jobId === 'DANCER' && Math.random() < 0.35) {
      mult *= 1.35;
      survivors.forEach((s) => {
        s.bardBuffUntil = Math.max(s.bardBuffUntil, state.elapsedSec + 4);
      });
      isCrit = true;
    } else if (hero.jobId === 'VALKYRIE') {
      mult *= 1.32;
      isCrit = true;
    } else if (hero.jobId === 'RUNE_KNIGHT') {
      mult *= 1.28;
      isCrit = true;
    } else if (hero.jobId === 'GUNNER' && Math.random() < 0.44) {
      mult *= 1.78;
      isCrit = true;
    } else if (hero.jobId === 'BEASTMASTER' && Math.random() < 0.42) {
      mult *= 1.66;
      isCrit = true;
    } else if (hero.jobId === 'CHRONOMANCER' && hero.mp > 0) {
      hero.mp -= 1;
      mult *= 1.56;
      survivors.forEach((s) => {
        s.bardBuffUntil = Math.max(s.bardBuffUntil, state.elapsedSec + 4);
      });
      isCrit = true;
    } else if (hero.jobId === 'ASTROLOGER' && hero.mp > 0) {
      hero.mp -= 1;
      mult *= 1.62;
      isCrit = true;
    }
    if ((hero.jobId === 'MAGE' || hero.jobId === 'SAGE') && hero.mp > 0) {
      hero.mp -= 1;
      mult *= hero.jobId === 'MAGE' ? 1.65 : 1.4;
      isCrit = true;
    } else if (hero.jobId === 'SUMMONER' && hero.mp > 0) {
      hero.mp -= 1;
      mult *= 1.6;
      isCrit = true;
    } else if (hero.jobId === 'MARTIAL_ARTIST' && Math.random() < 0.38) {
      mult *= 1.85;
      isCrit = true;
    } else if (hero.jobId === 'HUNTER' && Math.random() < 0.35) {
      mult *= 1.55;
      isCrit = true;
    } else if (hero.jobId === 'NINJA' && Math.random() < 0.35) {
      mult *= 1.5;
      isCrit = true;
    } else if (hero.jobId === 'FORTUNE_TELLER' && hero.mp > 0) {
      hero.mp -= 1;
      mult *= 1.38;
      survivors.forEach((s) => {
        s.mental = clamp(s.mental + 4, 0, 100);
      });
      isCrit = true;
    }
    if (hero.jobId === 'JESTER') {
      const r = Math.random();
      if (r < 0.18) {
        mult *= 3.0;
        isCrit = true;
      } else if (r > 0.85) {
        hero.actionCooldown = 1.6;
        pushVisual({
          actorName: hero.name,
          actorEmoji: '🃏',
          isBoss: false,
          text: `${hero.name}は魔王の前でズッコケた！`,
          damage: 0,
        });
        continue;
      }
    }
    mult *= 1 + hero.bossMultBonus;
    const bossEncouraged = hero.encourageUntil > state.elapsedSec;
    if (bossEncouraged) mult *= 1.35;
    if (hero.bardBuffUntil > state.elapsedSec) mult *= 1.18;
    if (hero.mental < 35) mult *= 0.82;

    const rawAtk = hero.atk * mult * (0.9 + Math.random() * 0.25);
    const dmg = Math.max(5, Math.round(rawAtk - boss.bossDef));
    boss.bossHp = Math.max(0, boss.bossHp - dmg);
    hero.stats.damageDealt += dmg;
    hero.actionCooldown = 1.75 / (hero.speed * (bossEncouraged ? 1.2 : 1.0));
    const bossHeroVfx = resolveHeroVfxKind(hero.jobId, isCrit);
    hero.lastCombatVisual = {
      actor: isCrit ? 'SKILL' : 'HERO',
      amount: dmg,
      label: '攻撃',
      at: state.elapsedSec,
      vfxKind: bossHeroVfx,
    };

    const speech = Math.random() < 0.35 ? pickDialogue(hero.jobId, 'BOSS_ATTACK') : `${hero.name}の攻撃！`;
    addLog(state, hero.id, 'COMBAT', `${hero.emoji} ${speech}（${dmg}ダメージ）`);
    pushVisual({
      actorName: hero.name,
      actorEmoji: hero.emoji,
      isBoss: false,
      text: isCrit ? `${hero.name}の会心の一撃！` : `${hero.name}の攻撃！`,
      damage: dmg,
      isCrit,
      vfxKind: bossHeroVfx,
    });

    if (boss.bossHp <= 0) break;
  }

  if (boss.bossHp <= 0) {
    finishGame(state, true);
    return;
  }

  const hpRatio = boss.bossHp / boss.bossMaxHp;
  if (hpRatio <= 0.3 && boss.bossPhase < 3) {
    boss.bossPhase = 3;
    boss.chargeWarning = '⚠️ 魔王が「終末の瘴気」を溜めている！';
  } else if (hpRatio <= 0.62 && boss.bossPhase < 2) {
    boss.bossPhase = 2;
  }

  boss.bossActionCooldown -= dt;
  if (boss.bossActionCooldown <= 0) {
    boss.bossActionCooldown = boss.bossPhase === 3 ? 1.75 : boss.bossPhase === 2 ? 2.0 : 2.25;
    const isAoe = boss.bossPhase >= 2 && (boss.chargeWarning !== null || Math.random() < 0.42);
    if (isAoe) {
      boss.chargeWarning = null;
      const baseAoe = Math.round(boss.bossAtk * (boss.bossPhase === 3 ? 0.96 : 0.8));
      survivors.forEach((h) => {
        const effDef = h.encourageUntil > state.elapsedSec ? Math.round(h.def * 1.35) : h.def;
        const dmg = Math.max(
          5,
          Math.round((baseAoe - effDef * 0.45) / (1 + boss.ancientBlessingStacks * 0.06))
        );
        h.hp = Math.max(0, h.hp - dmg);
        h.mental = clamp(h.mental - 6, 0, 100);
        if (h.hp <= 0 && !checkPhoenixRevive(state, h)) h.aiState = 'DEAD';
      });
      pushVisual({
        actorName: boss.bossName,
        actorEmoji: '🟣',
        isBoss: true,
        text: '魔王の「暗黒瘴気波」！全員に大ダメージ！',
        damage: baseAoe,
        vfxKind: 'DARK',
      });
    } else {
      // 並び順で前のキャラほど魔王の単体攻撃を受けやすい
      const bossWeighted: Hero[] = [];
      survivors.forEach((s) => {
        const slotIdx = state.heroes.findIndex((h) => h.id === s.id);
        const w = slotIdx <= 1 ? 3 : slotIdx <= 3 ? 2 : 1;
        for (let k = 0; k < w; k++) bossWeighted.push(s);
      });
      let target = pickRandom(bossWeighted.length > 0 ? bossWeighted : survivors);
      const knight = survivors.find((h) => h.jobId === 'KNIGHT' && h.hp > h.maxHp * 0.25);
      let covered = false;
      if (knight && knight.id !== target.id && Math.random() < 0.55) {
        target = knight;
        covered = true;
      }
      const effTargetDef =
        target.encourageUntil > state.elapsedSec ? Math.round(target.def * 1.35) : target.def;
      const dmg = Math.max(7, Math.round(boss.bossAtk * 1.15 - effTargetDef * 0.55));
      target.hp = Math.max(0, target.hp - dmg);
      target.mental = clamp(target.mental - 5, 0, 100);
      if (target.hp <= 0 && !checkPhoenixRevive(state, target)) target.aiState = 'DEAD';
      pushVisual({
        actorName: boss.bossName,
        actorEmoji: '😈',
        isBoss: true,
        text: covered
          ? `騎士${target.name}が魔王の一撃をかばった！`
          : `魔王の闇爪が${target.name}を襲う！`,
        damage: dmg,
        vfxKind: boss.bossPhase >= 3 ? 'FIRE' : 'DARK',
      });
    }

    if (state.heroes.every((h) => h.hp <= 0)) {
      finishGame(state, false);
    }
  }
}

function computeResult(state: GameState, victory: boolean): GameResult {
  const totalHeroes = state.heroes.length;
  const survivorsList = state.heroes.filter((h) => h.hp > 0);
  const survivors = survivorsList.length;
  const avgHpPercent =
    survivors > 0
      ? Math.round(
          (survivorsList.reduce((acc, h) => acc + h.hp / h.maxHp, 0) / totalHeroes) * 100
        )
      : 0;
  const explorationRate = getExplorationRate(state.maze);
  const hiddenFoundCount = state.ancientBlessingStacks;

  let score = 0;
  if (victory) {
    score += 50;
    if (survivors === totalHeroes) score += 25;
    else score += Math.max(0, survivors * 4);
    if (state.elapsedSec <= 165) score += 18;
    else if (state.elapsedSec <= 230) score += 12;
    else if (state.elapsedSec <= 299) score += 6;
    score += Math.min(12, state.rescueCount * 4);
    score += Math.round(avgHpPercent * 0.12);
  } else {
    score = Math.round(explorationRate * 0.3) + state.rescueCount * 3;
  }

  let rank: 'S' | 'A' | 'B' | 'C' = 'C';
  if (victory) {
    if (score >= 92 && survivors === totalHeroes) rank = 'S';
    else if (score >= 76) rank = 'A';
    else if (score >= 58) rank = 'B';
    else rank = 'C';
  }

  let title = '玉座のうっかり指揮官';
  let titleDesc = '100×100の広大迷宮をドタバタしながら踏破を見届けた王様。';

  if (!victory) {
    title = '武装を整えて再挑戦王';
    titleDesc = '魔王の壁は厚かった……次は宝箱や怪しい壁で武装を揃えて挑もう！';
  } else if (rank === 'S' && state.elapsedSec <= 175) {
    title = '迷宮踏破の神速名君';
    titleDesc = '100×100の大迷宮を誰一人欠けず驚異のスピードで制圧！歴史に刻まれる神采配！';
  } else if (state.rescueCount >= 3 && survivors === totalHeroes) {
    title = '過保護なレスキュー王';
    titleDesc = `救出回数${state.rescueCount}回！ピンチに即反応＆仲間同士の助け合いで全員生還！`;
  } else if (hiddenFoundCount >= 2) {
    title = '怪しい壁を暴く名探偵王';
    titleDesc = '怪しい壁から隠し通路を次々開通させ、古代の加護で魔王を圧倒した知略の王！';
  } else if (rank === 'S') {
    title = '完璧なる玉座の司令塔';
    titleDesc = '頼りない6人の隊列・休憩・武装を完全に掌握した理想の王様！';
  } else if (survivors === totalHeroes) {
    title = '優しきメンタルケア王';
    titleDesc = '誰一人見捨てず、励まし合いながら見事に魔王を討伐した！';
  } else {
    title = '現場猫系リアルタイム指揮官';
    titleDesc = '「ヨシ！」と言いながら広大な迷宮の危機を乗り越えた熱血の王。';
  }

  const mvp = [...state.heroes].sort(
    (a, b) =>
      b.stats.damageDealt + b.stats.roomsVisited * 8 + b.stats.hiddenFound * 60 -
      (a.stats.damageDealt + a.stats.roomsVisited * 8 + a.stats.hiddenFound * 60)
  )[0];

  const heroBadges: Record<string, string> = {};
  state.heroes.forEach((h) => {
    if (h.hp <= 0) heroBadges[h.id] = '💤 奮戦の果てに離脱';
    else if (h.id === mvp?.id) heroBadges[h.id] = '👑 本日のMVP';
    else if (h.equips.length >= 3) heroBadges[h.id] = '⚔️ フル武装のエース';
    else if (h.stats.hiddenFound >= 1) heroBadges[h.id] = '🚪 隠し通路の開拓者';
    else if (h.stats.trapsTriggered >= 2) heroBadges[h.id] = '💥 トラップ磁石';
    else if (h.stats.timesRescued >= 2) heroBadges[h.id] = '🆘 SOS常連さん';
    else if (h.stats.roomsVisited >= 28) heroBadges[h.id] = '🧭 大迷宮の踏破王';
    else heroBadges[h.id] = '✨ 無事生還';
  });

  return {
    victory,
    rank,
    clearTimeSec: Math.round(state.elapsedSec),
    survivors,
    totalHeroes,
    avgHpPercent,
    rescueCount: state.rescueCount,
    explorationRate,
    hiddenFoundCount,
    mappedWallsCount: state.maze.mappedWallsCount,
    totalEquipsCount: state.heroes.reduce((acc, h) => acc + h.equips.length, 0),
    title,
    titleDesc,
    mvpHeroId: mvp?.id ?? state.heroes[0].id,
    heroBadges,
  };
}

function finishGame(state: GameState, victory: boolean): void {
  state.phase = 'RESULT';
  state.result = computeResult(state, victory);
}

/** 1フレーム分のシミュレーション更新 */
export function tickGame(prevState: GameState, dtSec: number): GameState {
  if (prevState.phase === 'LOBBY' || prevState.phase === 'RESULT') {
    return prevState;
  }

  const dt = Math.min(dtSec, 0.25);
  const state: GameState = {
    ...prevState,
    maze: { ...prevState.maze },
    enemies: prevState.enemies.map((e) => ({
      ...e,
      position: { ...e.position },
      homePos: { ...e.homePos },
      moveTarget: e.moveTarget ? { ...e.moveTarget } : null,
    })),
    heroes: prevState.heroes.map((h) => ({
      ...h,
      position: { ...h.position },
      prevPosition: { ...h.prevPosition },
      moveTarget: h.moveTarget ? { ...h.moveTarget } : null,
      targetCell: h.targetCell ? { ...h.targetCell } : null,
      path: [...h.path],
      items: [...h.items],
      equips: [...h.equips],
      checkedWalls: [...h.checkedWalls],
      stats: { ...h.stats },
    })),
    skills: { ...prevState.skills },
    logs: [...prevState.logs],
    attackEffects: [...prevState.attackEffects],
    demonLordAssault: prevState.demonLordAssault
      ? { ...prevState.demonLordAssault, position: { ...prevState.demonLordAssault.position } }
      : null,
    seenEnemySprites: [...prevState.seenEnemySprites],
    foundItemKeys: [...prevState.foundItemKeys],
    bossBattle: prevState.bossBattle
      ? { ...prevState.bossBattle, visualEvents: [...prevState.bossBattle.visualEvents] }
      : null,
  };

  state.elapsedSec += dt;

  if (state.globalAlert && state.elapsedSec >= state.globalAlert.until) state.globalAlert = null;
  if (state.encounterBanner && state.elapsedSec >= state.encounterBanner.until)
    state.encounterBanner = null;
  if (state.itemGetBanner && state.elapsedSec >= state.itemGetBanner.until)
    state.itemGetBanner = null;
  if (state.demonLordEventBanner && state.elapsedSec >= state.demonLordEventBanner.until)
    state.demonLordEventBanner = null;

  if (state.phase === 'BOSS_BATTLE') {
    tickBossBattle(state, dt);
    return state;
  }

  // 終了したマップ攻撃エフェクトを自動掃除
  if (state.attackEffects.length > 0) {
    state.attackEffects = state.attackEffects.filter(
      (fx) => state.elapsedSec - fx.createdAt < fx.duration
    );
  }

  // === 魔王【完全臨界】マップ降臨・襲撃演出（時間切れ強制決戦への導入！） ===
  if (state.demonLordAssault && state.demonLordAssault.active) {
    const assault = state.demonLordAssault;
    const living = state.heroes.filter((h) => h.hp > 0);
    const targetHero =
      living.find((h) => h.id === assault.targetHeroId) ?? living[0];

    if (!targetHero) {
      state.demonLordAssault = null;
      finishGame(state, false);
      return state;
    }

    // 魔王が壁を無視して勇者たちへ猛スピードで迫る！
    const dx = targetHero.position.x - assault.position.x;
    const dy = targetHero.position.y - assault.position.y;
    const dist = Math.hypot(dx, dy);
    const step = 3.2 * dt;
    if (dist > 0.2) {
      assault.position = {
        x: assault.position.x + (dx / dist) * Math.min(step, dist),
        y: assault.position.y + (dy / dist) * Math.min(step, dist),
      };
    }

    // 降臨した魔王の周囲の霧を強制的に切り裂いて可視化
    const rx = Math.round(assault.position.x);
    const ry = Math.round(assault.position.y);
    for (let oy = -3; oy <= 3; oy++) {
      for (let ox = -3; ox <= 3; ox++) {
        const nx = rx + ox;
        const ny = ry + oy;
        if (inBounds(nx, ny, state.maze.width)) {
          const idx = tileIdx(nx, ny, state.maze.width);
          if (state.maze.seen[idx] === 0) state.maze.seen[idx] = SEEN_MAPPED;
        }
      }
    }

    // 魔王から勇者たちへ断続的な暗黒・炎・雷撃の先制砲撃エフェクト！
    if (state.elapsedSec - assault.lastStrikeAt >= 0.68) {
      assault.lastStrikeAt = state.elapsedSec;
      assault.strikeCount += 1;
      const vfxSeq: AttackVfxKind[] = ['DARK', 'FIRE', 'LIGHTNING'];
      const vfx = vfxSeq[assault.strikeCount % vfxSeq.length];
      const struck = living[assault.strikeCount % living.length];
      const grazeDmg = Math.max(4, Math.round(struck.maxHp * 0.08));
      struck.hp = Math.max(1, struck.hp - grazeDmg);
      struck.mental = clamp(struck.mental - 10, 0, 100);
      struck.lastCombatVisual = {
        actor: 'ENEMY',
        amount: grazeDmg,
        label: '👁️ 魔王襲撃!!',
        at: state.elapsedSec,
        vfxKind: vfx,
      };
      pushAttackEffect(state, vfx, assault.position, struck.position, grazeDmg, true);
      if (assault.strikeCount === 1) {
        addLog(state, targetHero.id, 'SOS', '😱 ま、魔王が玉座を離れて直接襲ってきたあああ！！（時間切れ！）');
      }
    }

    const elapsedAssault = state.elapsedSec - assault.startedAt;
    if (dist <= 1.25 || elapsedAssault >= assault.durationSec) {
      state.demonLordAssault = null;
      enterBossBattle(state, targetHero.id, true);
    }
    return state;
  }

  // === 時間制限での強制出現は廃止！代わりに時間経過＋定期魔王イベントで魔王がどんどん強大化＆見た目も進化！ ===
  // 開始から約4分で最終形態(260%)へ進化、その後約1分で上限カンスト(MAX 9999%)に達し、約5分目安でマップ直接襲撃へ！
  const isNormal = state.mapPattern === 'NORMAL';
  const lvCurve = Math.pow((Math.max(1, state.dungeonLevel) - 1) / 9, 1.35);
  const prevAwakening = state.demonLordAwakening;
  const baseGrowthRate = isNormal ? 0.42 + 0.06 * lvCurve : 0.44 + 0.06 * lvCurve;
  const growthRate =
    prevAwakening >= 5
      ? (isNormal ? 7.8 : 8.5) +
        Math.max(0, state.demonLordPower - 260) * (isNormal ? 0.068 : 0.074)
      : baseGrowthRate;
  state.demonLordPower = Math.min(
    DEMON_LORD_MAX_OVERDRIVE_POWER,
    Number((state.demonLordPower + growthRate * dt).toFixed(2))
  );
  state.demonLordAwakening = getAwakeningFromPower(state.demonLordPower, state.dungeonLevel);

  const triggerFinalFormOverdriveAlert = () => {
    const desc = `魔王が最終形態【${DEMON_LORD_FORM_NAMES[4]}】へ到達！魔力が極限上限(9999%)へ向けて暴走加速開始――カンスト前に討伐せよ！！`;
    state.demonLordEventBanner = {
      id: makeLogId(),
      title: '👁️ 最終形態到達・極限暴走!!',
      desc,
      powerGain: 0,
      until: state.elapsedSec + 7.0,
    };
    setAlert(
      state,
      `👁️ 最終形態【${DEMON_LORD_FORM_NAMES[4]}】到達！！MAX(9999%)到達で魔王がマップへ降臨します！！`,
      'SOS',
      7.0
    );
    addLog(state, 'SYSTEM', 'SOS', desc, false);
    maybeEmitReadinessComment(state, undefined, true);
  };

  if (prevAwakening < 5 && state.demonLordAwakening >= 5) {
    triggerFinalFormOverdriveAlert();
  }

  // 魔王戦力が完全上限(MAX 9999%・これ以上上昇しない状態)に達した場合：時間切れ！魔王がマップへ自ら降臨し勇者を襲撃→戦闘突入！
  if (
    state.demonLordPower >= DEMON_LORD_MAX_OVERDRIVE_POWER &&
    !state.demonLordAssault
  ) {
    const living = state.heroes.filter((h) => h.hp > 0);
    const targetHero =
      living.find((h) => h.id === state.selectedHeroId) ?? living[0];
    if (targetHero) {
      const spawnX = clamp(
        targetHero.position.x + (targetHero.position.x > state.maze.width / 2 ? -7 : 7),
        3,
        state.maze.width - 4
      );
      const spawnY = clamp(
        targetHero.position.y + (targetHero.position.y > state.maze.height / 2 ? -5 : 5),
        3,
        state.maze.height - 4
      );
      state.demonLordAssault = {
        active: true,
        position: { x: spawnX, y: spawnY },
        targetHeroId: targetHero.id,
        startedAt: state.elapsedSec,
        durationSec: 4.2,
        lastStrikeAt: state.elapsedSec - 0.5,
        strikeCount: 0,
      };
      state.mapOverlayOpen = false;
      const msg =
        '👁️ 時間切れ!! 魔王の力が極限上限(MAX 9999%)に到達！玉座を離れてマップ上へ降臨し、勇者たちへ直接襲撃を開始した！！';
      state.demonLordEventBanner = {
        id: makeLogId(),
        title: '👁️ 魔王【極限MAX】マップ降臨!!（時間切れ）',
        desc: msg,
        powerGain: 0,
        until: state.elapsedSec + 4.5,
      };
      setAlert(state, msg, 'SOS', 5.0);
      addLog(state, 'SYSTEM', 'SOS', msg, false);
      living.forEach((h) => {
        h.lastSpeech = '😱 魔王がこっちに襲ってきた！！もう逃げられない！！';
        h.lastSpeechType = 'SOS';
        h.lastSpeechAt = state.elapsedSec;
      });
      return state;
    }
  }

  if (state.elapsedSec >= state.nextDemonEventAt) {
    const isFinalOverdrive = state.demonLordAwakening >= 5;
    const stepSec = isFinalOverdrive
      ? isNormal
        ? 24
        : 20
      : isNormal
      ? Math.round(66 - lvCurve * 8)
      : Math.round(62 - lvCurve * 8);
    const gainScale = isNormal ? 0.72 + 0.14 * lvCurve : 0.76 + 0.14 * lvCurve;
    const calcEventGain = (base: number) => {
      const normalGain = Math.round(base * gainScale);
      return isFinalOverdrive
        ? Math.round(normalGain * 2.5 + state.demonLordPower * 0.12)
        : normalGain;
    };
    const beforeEventAwakening = state.demonLordAwakening;
    const eventIdx = Math.floor(state.nextDemonEventAt / Math.max(15, stepSec)) % 5;
    state.nextDemonEventAt += stepSec;

    if (eventIdx === 1) {
      const gain = calcEventGain(14);
      state.demonLordPower = Math.min(9999, state.demonLordPower + gain);
      state.demonLordEventBanner = {
        id: makeLogId(),
        title: isFinalOverdrive ? '👁️ 暴走事象：星界魔力の無限吸収' : '🌑 魔王イベント：暗黒魔力吸収',
        desc: `魔王が迷宮の闇を吸収し、戦力が +${gain}% 急上昇！（現在 ${Math.round(state.demonLordPower)}%）`,
        powerGain: gain,
        until: state.elapsedSec + 5.2,
      };
      setAlert(state, `🌑 魔王が暗黒魔力を吸収！魔王戦力 ${Math.round(state.demonLordPower)}% に上昇！`, 'OMEN', 5);
    } else if (eventIdx === 2) {
      const gain = calcEventGain(14);
      state.demonLordPower = Math.min(9999, state.demonLordPower + gain);
      const summonCount = isNormal ? 2 : 3;
      for (let k = 0; k < summonCount; k++) {
        const rx = clamp(state.demonLordPos.x + Math.floor(Math.random() * 25 - 12), 4, state.maze.width - 5);
        const ry = clamp(state.demonLordPos.y + Math.floor(Math.random() * 25 - 12), 4, state.maze.height - 5);
        if (isWalkableTile(state.maze.tiles[tileIdx(rx, ry, state.maze.width)])) {
          const spawned = createEnemyForRoom('STRONG_ENEMY', `evt_${Math.floor(state.elapsedSec)}_${k}`, 8, { x: rx, y: ry }, state.dungeonLevel, state.maze.width, state.mapPattern);
          if (spawned) state.enemies.push(spawned);
        }
      }
      state.demonLordEventBanner = {
        id: makeLogId(),
        title: isFinalOverdrive ? '👁️ 暴走事象：終末親衛隊の大量召喚' : '🦇 魔王イベント：親衛隊の増援召喚',
        desc: `魔王が新たな精鋭魔物を召喚＆戦力 +${gain}%！（現在 ${Math.round(state.demonLordPower)}%）`,
        powerGain: gain,
        until: state.elapsedSec + 5.2,
      };
      setAlert(state, `🦇 魔王が親衛隊を増援召喚！魔王戦力 ${Math.round(state.demonLordPower)}%！`, 'OMEN', 5);
    } else if (eventIdx === 3) {
      const gain = calcEventGain(16);
      state.demonLordPower = Math.min(9999, state.demonLordPower + gain);
      state.heroes.forEach((h) => {
        if (h.hp > 0) {
          h.mental = clamp(h.mental - Math.round((isNormal ? 7 : 10) * RARITY_META[h.rarity].mentalResist), 0, 100);
        }
      });
      state.demonLordEventBanner = {
        id: makeLogId(),
        title: isFinalOverdrive ? '👁️ 暴走事象：深淵崩壊の絶望波動' : '🟣 魔王イベント：深淵瘴気の大氾濫',
        desc: `玉座から瘴気波が押し寄せ全勇者の士気が動揺！魔王戦力 +${gain}%！`,
        powerGain: gain,
        until: state.elapsedSec + 5.2,
      };
      setAlert(state, `🟣 魔王の瘴気大氾濫！全員の精神力が減少＆魔王戦力 ${Math.round(state.demonLordPower)}%！`, 'OMEN', 5);
    } else if (eventIdx === 4) {
      const gain = calcEventGain(22);
      state.demonLordPower = Math.min(9999, state.demonLordPower + gain);
      const rx = clamp(state.startPos.x + Math.floor(Math.random() * 60 - 30), 4, state.maze.width - 5);
      const ry = clamp(state.startPos.y + Math.floor(Math.random() * 60 - 30), 4, state.maze.height - 5);
      if (isWalkableTile(state.maze.tiles[tileIdx(rx, ry, state.maze.width)])) {
        state.enemies.push(createSpecialEnemy('RARE', `evt_${Math.floor(state.elapsedSec)}`, { x: rx, y: ry }, state.dungeonLevel, state.mapPattern));
      }
      state.demonLordEventBanner = {
        id: makeLogId(),
        title: isFinalOverdrive ? '👁️ 暴走事象：虚空臨界・無限覚醒' : '🔥 魔王イベント：紅月の覚醒儀式',
        desc: `魔王が大幅強化(+${gain}%)！同時に迷宮へ激レア魔物が出現した気配！`,
        powerGain: gain,
        until: state.elapsedSec + 5.5,
      };
      setAlert(state, `🔥 紅月の覚醒儀式！魔王戦力 ${Math.round(state.demonLordPower)}%！急いで発見を！`, 'SOS', 5.5);
    } else {
      const gain = calcEventGain(25);
      state.demonLordPower = Math.min(9999, state.demonLordPower + gain);
      state.demonLordEventBanner = {
        id: makeLogId(),
        title: isFinalOverdrive ? '👁️ 暴走事象：宇宙終焉の咆哮' : '⚡ 魔王イベント：終末の玉座咆哮',
        desc: `魔王がさらに強大化(+${gain}%)！これ以上長引くと討伐が極めて困難に！！`,
        powerGain: gain,
        until: state.elapsedSec + 5.5,
      };
      setAlert(state, `⚡ 魔王の終末咆哮！戦力 ${Math.round(state.demonLordPower)}% 到達！！`, 'SOS', 5.5);
    }
    state.demonLordAwakening = getAwakeningFromPower(state.demonLordPower, state.dungeonLevel);
    addLog(state, 'SYSTEM', 'OMEN', state.demonLordEventBanner.desc, false);
    if (beforeEventAwakening < 5 && state.demonLordAwakening >= 5) {
      triggerFinalFormOverdriveAlert();
    } else {
      maybeEmitReadinessComment(state, undefined, true);
    }
  }

  state.stage = getStageFromElapsed(state.elapsedSec);
  if (state.stage === 'MID' && !state.midStageTriggered) {
    state.midStageTriggered = true;
    setAlert(state, '⚠️ 中盤突入！徘徊する魔物たちが凶暴化！', 'OMEN', 5);
    let upgraded = 0;
    for (let i = 0; i < state.enemies.length && upgraded < 4; i++) {
      const e = state.enemies[i];
      if (e.hp > 0 && !e.isStrong && !e.isMimic && !e.inCombat) {
        const distBoss = manhattanDist(e.position, state.demonLordPos);
        const strong = createEnemyForRoom(
          'STRONG_ENEMY',
          `mid_${i}`,
          distBoss,
          e.position,
          state.dungeonLevel,
          state.maze.width,
          state.mapPattern
        );
        if (strong) {
          state.enemies[i] = strong;
          upgraded++;
        }
      }
    }
  }
  if (state.stage === 'LATE' && !state.lateStageTriggered) {
    state.lateStageTriggered = true;
    setAlert(state, '🔥 終盤突入！魔王の魔力上昇＆移動テンポUP！', 'OMEN', 5.5);
  }

  const tempoMult = state.stage === 'LATE' ? 1.42 : 1.0;
  const secondTick = Math.floor(state.elapsedSec) !== Math.floor(state.elapsedSec - dt);

  state.skills.rallyCooldown = Math.max(0, state.skills.rallyCooldown - dt);
  state.skills.rescueCooldown = Math.max(0, state.skills.rescueCooldown - dt);
  state.skills.encourageCooldown = Math.max(0, state.skills.encourageCooldown - dt);

  if (secondTick) {
    state.heroes
      .filter((h) => h.hp > 0 && h.isSos)
      .forEach((sosH) => dispatchNearbyRescuers(state, sosH));
    state.bossAssessment = evaluatePartyVsDemonLord(state);
    maybeEmitReadinessComment(state);
  }

  if (state.rallyActive && !state.heroes.some((h) => h.hp > 0 && h.isRallied)) {
    state.rallyActive = false;
    state.rallyTargetPos = null;
  }

  // 1. 徘徊する敵キャラクターの移動＆追尾を更新！
  tickEnemiesMovement(state, dt, tempoMult);

  // 2. 各勇者の思考・移動・休憩・調査を更新
  for (const hero of state.heroes) {
    if (hero.hp <= 0) {
      hero.aiState = 'DEAD';
      continue;
    }

    hero.speechCooldown = Math.max(0, hero.speechCooldown - dt);
    const alliesNear = getAlliesNearby(state, hero.position, 3, hero.id);

    if (hero.poisonTicks > 0 && secondTick) {
      hero.poisonTicks -= 1;
      hero.hp = Math.max(1, hero.hp - 5);
      hero.lastCombatVisual = { actor: 'ENEMY', amount: 5, label: '☠️毒', at: state.elapsedSec };
    }
    if (hero.regenPerSec > 0 && secondTick && hero.hp < hero.maxHp) {
      hero.hp = Math.min(hero.maxHp, hero.hp + hero.regenPerSec);
    }

    const hasProtector =
      hero.jobId === 'HERO' ||
      hero.jobId === 'KNIGHT' ||
      hero.jobId === 'PALADIN' ||
      hero.jobId === 'SAMURAI' ||
      alliesNear.some((a) => a.jobId === 'HERO' || a.jobId === 'KNIGHT' || a.jobId === 'PALADIN');
    const hasBard =
      hero.jobId === 'BARD' ||
      hero.jobId === 'DANCER' ||
      alliesNear.some((a) => a.jobId === 'BARD' || a.jobId === 'DANCER');
    const hasFortune =
      hero.jobId === 'FORTUNE_TELLER' ||
      alliesNear.some((a) => a.jobId === 'FORTUNE_TELLER');

    if (hero.omenLevel > 0) {
      const miasmaDrain = (hero.omenLevel === 2 ? 1.5 : 0.65) * (state.stage === 'LATE' ? 1.25 : 1.0);
      hero.mental = clamp(hero.mental - miasmaDrain * (hasProtector ? 0.55 : 1) * dt, 0, 100);
    }

    if (alliesNear.length === 0) {
      hero.aloneSeconds += dt;
      if (hero.aloneSeconds > 24) {
        const aloneDrain = (state.stage === 'EARLY' ? 0.5 : 0.85) * (hasProtector ? 0.65 : 1);
        hero.mental = clamp(hero.mental - aloneDrain * dt, 0, 100);
      }
    } else {
      hero.aloneSeconds = 0;
      hero.mental = clamp(hero.mental + 1.8 * dt, 0, 100);
    }

    if (hasBard) {
      hero.mental = clamp(hero.mental + 3.2 * dt, 0, 100);
      hero.bardBuffUntil = Math.max(hero.bardBuffUntil, state.elapsedSec + 1.5);
    }
    if (hasFortune) {
      hero.mental = clamp(hero.mental + 1.4 * dt, 0, 100);
    }

    // 占い師の自動占断（25秒ごとに魔王の方角を占って20秒間コンパスHUDも起動！）
    if (
      hero.jobId === 'FORTUNE_TELLER' &&
      secondTick &&
      Math.floor(state.elapsedSec) > 0 &&
      Math.floor(state.elapsedSec) % 25 === 0
    ) {
      const dir = getDirectionLabel(hero.position, state.demonLordPos);
      state.compassActiveUntil = Math.max(state.compassActiveUntil, state.elapsedSec + 20);
      state.compassHint = {
        directionText: `${dir}の方角（星占）`,
        fromPos: { ...hero.position },
        foundAt: state.elapsedSec,
      };
      addLog(state, hero.id, 'INSPECT', `🌙 水晶玉が輝きました！20秒間コンパスで【${dir}】を照らしますわ！`);
      setAlert(state, `🌙 占い師${hero.name}の星占：コンパス起動（魔王は【${dir}】）！`, 'GOLD', 4.5);
    }

    // 錬金術師の自動調合（30秒ごとにポーション・爆弾・聖水のいずれかを自動生成！）
    if (
      hero.jobId === 'ALCHEMIST' &&
      secondTick &&
      Math.floor(state.elapsedSec) > 0 &&
      Math.floor(state.elapsedSec) % 30 === 0 &&
      hero.items.length < 2
    ) {
      const crafted = pickRandom<ItemType>(['POTION', 'BOMB', 'HOLY_WATER']);
      hero.items.push(crafted);
      addLog(state, hero.id, 'INSPECT', `⚗️ 錬金調合成功！【${ITEM_META[crafted].name}】を作り出しました！`);
    }

    const inAnyActiveCombat = state.enemies.some(
      (e) => e.hp > 0 && e.inCombat && manhattanDist(hero.position, e.position) <= 3
    );

    if ((hero.jobId === 'PRIEST' || hero.jobId === 'PALADIN') && hero.mp > 0 && !inAnyActiveCombat) {
      const injured = [hero, ...alliesNear].find((a) => a.hp < a.maxHp * 0.72 || a.poisonTicks > 0);
      if (injured && hero.actionCooldown <= 0) {
        hero.mp -= 1;
        const heal = 30;
        injured.hp = Math.min(injured.maxHp, injured.hp + heal);
        injured.poisonTicks = 0;
        injured.mental = clamp(injured.mental + 9, 0, 100);
        hero.actionCooldown = 3.5;
        addLog(state, hero.id, 'INFO', `✨ ${injured.name}の傷を癒やした（HP+${heal}）`);
      }
    }

    if (hero.mental < 35 && hero.speechCooldown <= 0 && hero.aiState !== 'COMBAT') {
      addLog(state, hero.id, 'MENTAL_LOW', pickDialogue(hero.jobId, 'MENTAL_LOW'));
      hero.speechCooldown = 9 + Math.random() * 4;
    }

    if (hero.trappedUntil > state.elapsedSec) {
      hero.aiState = 'TRAPPED';
      continue;
    } else if (hero.aiState === 'TRAPPED') {
      hero.aiState = 'EXPLORING';
      if (hero.isSos && hero.sosReason === '罠で足止め') {
        hero.isSos = false;
        hero.sosReason = null;
      }
      addLog(state, hero.id, 'INFO', 'ふぅ……なんとか自力で罠から抜け出せた！');
    }

    if (inAnyActiveCombat && hero.aiState !== 'FLEEING') {
      continue;
    }

    // === 戦闘離脱後に敵が追いかけてきた場合の自律判断（勝算＆性格で逃げる／迎え撃つを決定！） ===
    if (!inAnyActiveCombat && secondTick && handlePursuingEnemyReaction(state, hero)) {
      continue;
    }

    // === 強い敵が視界に入ったら遭遇前に逃げる自律回避AI！ ===
    if (!inAnyActiveCombat && secondTick && tryFleeFromStrongEnemyInSight(state, hero)) {
      continue;
    }

    tryAutoUseItems(state, hero, false, null);

    // 休憩による体力回復
    const wantsAutoRest =
      hero.command === 'EXPLORE' &&
      !hero.assistingHeroId &&
      !hero.isRallied &&
      hero.hp < hero.maxHp * 0.56 &&
      hero.restUntil <= state.elapsedSec &&
      !hero.moveTarget;

    if (wantsAutoRest) {
      hero.aiState = 'RESTING';
      hero.restUntil = state.elapsedSec + 6.5;
      hero.path = [];
      addLog(state, hero.id, 'INFO', '⛺ 体力が減ってきた…少し休憩して回復しよう！');
    }

    if (hero.command === 'REST' || (hero.aiState === 'RESTING' && hero.restUntil > state.elapsedSec)) {
      hero.aiState = 'RESTING';
      hero.moveTarget = null;
      hero.moveProgress = 0;
      hero.path = [];
      if (secondTick) {
        const healAmt = Math.max(8, Math.round(hero.maxHp * (alliesNear.length > 0 ? 0.12 : 0.09)));
        hero.hp = Math.min(hero.maxHp, hero.hp + healAmt);
        hero.poisonTicks = 0;
        hero.mental = clamp(hero.mental + 6, 0, 100);
        if (Math.floor(state.elapsedSec) % 2 === 0 && hero.mp < hero.maxMp) hero.mp += 1;
        hero.lastCombatVisual = { actor: 'HEAL', amount: healAmt, label: '⛺休憩回復', at: state.elapsedSec };
      }
      if (hero.hp >= hero.maxHp && (hero.command !== 'REST' || hero.mp >= hero.maxMp)) {
        hero.aiState = 'EXPLORING';
        hero.restUntil = 0;
        if (hero.command === 'REST') hero.command = 'EXPLORE';
        addLog(state, hero.id, 'INFO', '⛺ すっかり体力が回復した！さあ探索再開だ！');
      } else if (hero.command !== 'REST' && hero.hp >= hero.maxHp * 0.88) {
        hero.aiState = 'EXPLORING';
        hero.restUntil = 0;
        addLog(state, hero.id, 'INFO', '⛺ よし、体力が回復した！進もう！');
      }
      continue;
    } else if (hero.aiState === 'RESTING') {
      hero.aiState = 'EXPLORING';
    }

    // 精査（怪しい壁の調査：調べるのが苦手なキャラはしっかり時間がかかる！）
    if (hero.command === 'INSPECT') {
      hero.aiState = 'INSPECTING';
      hero.moveTarget = null;
      hero.moveProgress = 0;
      hero.path = [];
      const effSpeed = getEffectiveInspectSpeed(hero);
      const mentalFactor = hero.mental < 35 ? 0.55 : 1.0;
      const buffFactor =
        (hero.encourageUntil > state.elapsedSec ? 1.35 : 1.0) *
        (hero.trait === 'SHOW_OFF' && state.selectedHeroId === hero.id ? 1.15 : 1.0);
      // 基礎 17%/秒 × 得意不得意(0.31〜2.18) -> 得意職は約3秒、苦手職(戦士等)は約14〜18秒！
      hero.inspectProgress = Math.min(
        100,
        hero.inspectProgress + 17 * effSpeed * mentalFactor * buffFactor * tempoMult * dt
      );

      if (hero.speechCooldown <= 0) {
        addLog(
          state,
          hero.id,
          'INSPECT',
          effSpeed < 0.7
            ? '🔍 うーん、細かい調査は苦手なんだよなぁ…まだかかりそうだ…'
            : pickDialogue(hero.jobId, 'INSPECT')
        );
        hero.speechCooldown = 6;
      }
      if (hero.inspectProgress >= 100) {
        completeTileInspect(state, hero);
      }
      continue;
    }

    const leader = getSquadLeader(state, hero);
    const isFollower = leader !== null && leader.id !== hero.id;

    if (hero.assistingHeroId) {
      const sosTarget = state.heroes.find(
        (h) => h.id === hero.assistingHeroId && h.hp > 0 && h.isSos
      );
      if (!sosTarget) {
        hero.assistingHeroId = null;
        hero.aiState = 'EXPLORING';
        hero.path = [];
      } else {
        hero.aiState = 'ASSISTING';
        const distToSos = manhattanDist(hero.position, sosTarget.position);
        if (distToSos <= 3) {
          if (distToSos <= 1 && sosTarget.trappedUntil > state.elapsedSec) {
            sosTarget.trappedUntil = 0;
            sosTarget.aiState = 'EXPLORING';
            resolveRescue(state, sosTarget, `${hero.name}の駆けつけ救出`);
            continue;
          }
          // 強敵SOSへの援軍が到着したら、周囲の強敵へ全員で突撃して一緒に倒す！
          const nearbyTargetEnemy = state.enemies.find(
            (e) =>
              e.hp > 0 &&
              (e.isStrong || e.isCalamity || e.tier >= 3 || e.inCombat) &&
              manhattanDist(e.position, sosTarget.position) <= 7
          );
          if (nearbyTargetEnemy) {
            hero.path = findPathKnownMazeBFS(
              state.maze,
              hero.position,
              nearbyTargetEnemy.position,
              800
            );
            if (sosTarget.aiState !== 'COMBAT' && sosTarget.path.length === 0) {
              sosTarget.path = findPathKnownMazeBFS(
                state.maze,
                sosTarget.position,
                nearbyTargetEnemy.position,
                800
              );
              addLog(
                state,
                hero.id,
                'COMBAT',
                `⚔️ 援軍到着！${sosTarget.name}と一緒に【${nearbyTargetEnemy.name}】を討伐するぞ！！`
              );
            }
          } else if (
            sosTarget.sosReason?.includes('発見・共闘要請') &&
            sosTarget.aiState !== 'COMBAT' &&
            sosTarget.trappedUntil <= state.elapsedSec
          ) {
            // 強敵がすでにいなくなっていればSOS解除して探索復帰
            sosTarget.isSos = false;
            sosTarget.sosReason = null;
            hero.assistingHeroId = null;
            hero.aiState = 'EXPLORING';
            hero.path = [];
            continue;
          } else if (distToSos > 1) {
            hero.path = findPathKnownMazeBFS(state.maze, hero.position, sosTarget.position, 1200);
          } else if (!samePos(hero.position, sosTarget.position)) {
            hero.path = [{ ...sosTarget.position }];
          }
        } else if (hero.path.length === 0) {
          hero.path = findPathKnownMazeBFS(state.maze, hero.position, sosTarget.position, 2600);
        }
      }
    } else if (hero.command === 'REGROUP' && hero.regroupTargetHeroId) {
      const ally = state.heroes.find((h) => h.id === hero.regroupTargetHeroId && h.hp > 0);
      if (!ally || manhattanDist(hero.position, ally.position) <= 1) {
        hero.command = 'EXPLORE';
        hero.regroupTargetHeroId = null;
        hero.aiState = 'EXPLORING';
        hero.path = [];
        hero.mental = clamp(hero.mental + 10, 0, 100);
        if (ally) {
          const squad = ally.squadId ?? 'G';
          ally.squadId = squad;
          hero.squadId = squad;
          hero.isSquadLeader = false;
          addLog(state, hero.id, 'INFO', `🤝 ${ally.name}と合流！ここからはチームで一緒に行動だ！`);
        }
        continue;
      }
      hero.aiState = 'REGROUPING';
      if (hero.path.length === 0) {
        hero.path = findPathKnownMazeBFS(state.maze, hero.position, ally.position, 2600);
      }
    } else if (hero.command === 'MOVE_TO_CELL' && hero.targetCell) {
      if (samePos(hero.position, hero.targetCell)) {
        hero.command = 'EXPLORE';
        hero.targetCell = null;
        hero.isRallied = false;
        hero.aiState = 'EXPLORING';
        hero.path = [];
        continue;
      }
      hero.aiState = 'REGROUPING';
      if (hero.path.length === 0) {
        const goalIdx = tileIdx(hero.targetCell.x, hero.targetCell.y, state.maze.width);
        if (state.maze.seen[goalIdx] > 0 && !isWalkableTile(state.maze.tiles[goalIdx])) {
          const adj = getWalkableNeighbors(state.maze, hero.targetCell);
          if (adj.length > 0) hero.targetCell = adj[0];
          else {
            hero.command = 'EXPLORE';
            hero.targetCell = null;
            hero.isRallied = false;
            continue;
          }
        }
        hero.path = findPathKnownMazeBFS(state.maze, hero.position, hero.targetCell, 3800);
        if (hero.path.length === 0) {
          hero.command = 'EXPLORE';
          hero.targetCell = null;
          hero.isRallied = false;
        }
      }
    } else if (hero.aiState === 'FLEEING' && (hero.moveTarget || hero.path.length > 0)) {
      // 強敵から逃走中のパスを完了するまで FLEEING 状態を維持
      hero.aiState = 'FLEEING';
    } else if (isFollower && leader) {
      const distToLeader = manhattanDist(hero.position, leader.position);
      if (leader.aiState === 'RESTING' && distToLeader <= 2 && hero.hp < hero.maxHp) {
        hero.aiState = 'RESTING';
        hero.restUntil = Math.max(hero.restUntil, state.elapsedSec + 2);
        continue;
      }
      hero.aiState = 'EXPLORING';
      if (distToLeader >= 2 && !hero.moveTarget && hero.path.length === 0) {
        hero.path = findPathKnownMazeBFS(state.maze, hero.position, leader.position, 1800).slice(0, 6);
      }
    } else {
      hero.aiState = 'EXPLORING';
      if (!hero.moveTarget && hero.path.length === 0) {
        hero.actionCooldown -= dt * tempoMult;
        if (hero.actionCooldown <= 0) {
          if (hero.mental < 35 && Math.random() < 0.52) {
            hero.aiState = 'LOW_MENTAL_STALL';
            hero.actionCooldown = 3.0;
            if (hero.speechCooldown <= 0) {
              addLog(state, hero.id, 'MENTAL_LOW', pickDialogue(hero.jobId, 'IDLE_STALL'));
              hero.speechCooldown = 7;
            }
            continue;
          }

          let nearChest: GridPos | null = null;
          for (let dy = -4; dy <= 4 && !nearChest; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
              const nx = hero.position.x + dx;
              const ny = hero.position.y + dy;
              if (!inBounds(nx, ny, state.maze.width)) continue;
              const idx = tileIdx(nx, ny, state.maze.width);
              if (state.maze.seen[idx] === 0) continue;
              if (!hasLineOfSight(state.maze.tiles, state.maze.width, hero.position, { x: nx, y: ny })) continue;
              const ev = getEventAt(state.maze, { x: nx, y: ny });
              if (ev && ev.type === 'TREASURE' && !ev.cleared) {
                nearChest = { x: nx, y: ny };
                break;
              }
            }
          }

          if (nearChest) {
            hero.path = findPathKnownMazeBFS(state.maze, hero.position, nearChest, 800);
          } else if (
            (hero.trait === 'DIRECTION_BLIND' || hero.rarity === 'C') &&
            Math.random() < (hero.rarity === 'C' ? 0.16 : 0.08)
          ) {
            const nbs = getWalkableNeighbors(state.maze, hero.position);
            if (nbs.length > 0) hero.path = [pickRandom(nbs)];
          } else {
            const otherLeadersPos = state.heroes
              .filter((o) => o.id !== hero.id && o.hp > 0 && (o.squadId === null || o.squadId !== hero.squadId))
              .map((o) => o.position);
            const heroIdx = state.heroes.findIndex((x) => x.id === hero.id);
            const radialDir = RADIAL_EXPLORE_DIRS[heroIdx % RADIAL_EXPLORE_DIRS.length];
            const dangerZones = getDangerousEnemyPositions(state, hero);
            hero.path = findNearestUnvisitedPath(
              state.maze,
              hero.position,
              otherLeadersPos,
              radialDir,
              4800,
              dangerZones,
              4
            );
            // 強敵迂回で道が見つからなければ制限なしでフォールバック探索
            if (hero.path.length === 0 && dangerZones.length > 0) {
              hero.path = findNearestUnvisitedPath(state.maze, hero.position, otherLeadersPos, radialDir);
            }
          }

          // 近傍BFSで未知マスが見つからなかった場合でも、マップ全体の最も近い未知エリアへ確実に切り開いて進む！
          if (hero.path.length === 0) {
            const size = state.maze.width;
            let bestUnseen: GridPos | null = null;
            let bestD = 9999;
            for (let sy = 2; sy < size - 2; sy += 2) {
              for (let sx = 2; sx < size - 2; sx += 2) {
                const idx = tileIdx(sx, sy, size);
                if (state.maze.seen[idx] === 0 && isWalkableTile(state.maze.tiles[idx])) {
                  const d = Math.abs(sx - hero.position.x) + Math.abs(sy - hero.position.y);
                  if (d < bestD) {
                    bestD = d;
                    bestUnseen = { x: sx, y: sy };
                  }
                }
              }
            }
            if (bestUnseen) {
              hero.path = findPathKnownMazeBFS(state.maze, hero.position, bestUnseen, 4200).slice(0, 20);
            }
            if (hero.path.length === 0) {
              const nbs = getWalkableNeighbors(state.maze, hero.position);
              if (nbs.length > 0) hero.path = [pickRandom(nbs)];
              else hero.actionCooldown = 1.5;
            }
          }
        }
      }
    }

    // パスから次の1歩を取り出す（進行方向 facing を更新＆未発見の壁に突き当たったらリルート！）
    if (!hero.moveTarget && hero.path.length > 0) {
      const nextStep = hero.path[0];
      const nextIdx = tileIdx(nextStep.x, nextStep.y, state.maze.width);
      if (isWalkableTile(state.maze.tiles[nextIdx])) {
        hero.facing = computeFacingFromStep(hero.position, nextStep, hero.facing);
        hero.moveTarget = nextStep;
        hero.path.shift();
      } else {
        if (state.maze.seen[nextIdx] === 0) {
          state.maze.seen[nextIdx] = SEEN_MAPPED;
          state.maze.mappedWallsCount += 1;
          state.maze.renderVersion += 1;
        }
        hero.path = [];
        const goal =
          hero.command === 'MOVE_TO_CELL' && hero.targetCell
            ? hero.targetCell
            : hero.assistingHeroId
            ? state.heroes.find((h) => h.id === hero.assistingHeroId)?.position ?? null
            : hero.command === 'REGROUP' && hero.regroupTargetHeroId
            ? state.heroes.find((h) => h.id === hero.regroupTargetHeroId)?.position ?? null
            : null;
        if (goal) {
          hero.path = findPathKnownMazeBFS(state.maze, hero.position, goal, 3800);
          if (hero.speechCooldown <= 0) {
            addLog(state, hero.id, 'INFO', '🧱 おっと壁に阻まれた！別ルートへ切り替えて迂回するぞ！');
            hero.speechCooldown = 4.5;
          }
        }
      }
    }

    if (hero.moveTarget) {
      const mentalSlow = hero.mental < 35 ? 0.72 : 1.0;
      const assistBoost = hero.aiState === 'ASSISTING' ? 1.32 : 1.0;
      const fleeBoost = hero.aiState === 'FLEEING' ? 1.28 : 1.0;
      const encourageSpeedBoost = hero.encourageUntil > state.elapsedSec ? 1.25 : 1.0;
      const powerDrinkBoost = hero.powerDrinkUntil > state.elapsedSec ? 1.2 : 1.0;
      // 班人数に応じた「探索速度 vs 生存率」のジレンマ！
      // 単独(1人)=超高速(+28%)/視界+1、2人班=0.96x、3人班=0.90x、4〜6人大部隊=0.84x(探索は遅いが鉄壁！)
      const squadSize = getEffectiveSquadSize(state, hero);
      const soloVsSquadMult =
        squadSize <= 1
          ? 1.32
          : isFollower
          ? 1.12
          : squadSize === 2
          ? 0.96
          : squadSize === 3
          ? 0.9
          : 0.84;
      const moveRate =
        1.14 *
        hero.speed *
        mentalSlow *
        assistBoost *
        fleeBoost *
        encourageSpeedBoost *
        powerDrinkBoost *
        soloVsSquadMult *
        tempoMult;
      hero.moveProgress += moveRate * dt;

      if (hero.moveProgress >= 1) {
        hero.prevPosition = { ...hero.position };
        hero.position = { ...hero.moveTarget };
        hero.moveTarget = null;
        hero.moveProgress = 0;

        handleEnterTile(state, hero);
        if (state.phase !== 'EXPLORING') return state;

        if (hero.path.length > 0 && (hero.command === 'MOVE_TO_CELL' || hero.assistingHeroId || hero.command === 'REGROUP')) {
          const blockedOnPath = hero.path.some((p) => {
            const idx = tileIdx(p.x, p.y, state.maze.width);
            return state.maze.seen[idx] > 0 && !isWalkableTile(state.maze.tiles[idx]);
          });
          if (blockedOnPath) {
            const goal =
              hero.command === 'MOVE_TO_CELL' && hero.targetCell
                ? hero.targetCell
                : hero.assistingHeroId
                ? state.heroes.find((h) => h.id === hero.assistingHeroId)?.position ?? null
                : hero.command === 'REGROUP' && hero.regroupTargetHeroId
                ? state.heroes.find((h) => h.id === hero.regroupTargetHeroId)?.position ?? null
                : null;
            if (goal) {
              hero.path = findPathKnownMazeBFS(state.maze, hero.position, goal, 3800);
              if (hero.speechCooldown <= 0) {
                addLog(state, hero.id, 'INFO', '🧱 先に壁を発見！ルートを切り替えて回り込むぞ！');
                hero.speechCooldown = 5;
              }
            }
          }
        }

        const openWays = getWalkableNeighbors(state.maze, hero.position).length;
        hero.actionCooldown = openWays >= 3 ? 0.45 : 0.1;

        if (hero.speechCooldown <= 0 && hero.aiState === 'EXPLORING' && Math.random() < 0.14) {
          addLog(state, hero.id, 'INFO', pickDialogue(hero.jobId, 'EXPLORE'));
          hero.speechCooldown = 8.5;
        }
      }
    }
  }

  // 3. 全生存敵の複数人共闘ティック
  for (const enemy of state.enemies) {
    if (enemy.hp > 0) {
      tickCombatForEnemy(state, enemy, dt, tempoMult);
    }
  }

  if (state.heroes.every((h) => h.hp <= 0)) {
    finishGame(state, false);
  }

  return state;
}

// =========================================================================
// 王様の探索中コマンド群（魔王戦は完全オートのため EXPLORING 専用）
// =========================================================================

export function setPartyFormation(prevState: GameState, mode: FormationMode): GameState {
  if (prevState.phase !== 'EXPLORING') return prevState;
  const seps = presetToSeparators(mode);
  return applySquadSeparators(prevState, seps);
}

/** セパレータ配列（例: 123x45x6）を探索中のパーティへ即座に反映！ */
export function applySquadSeparators(prevState: GameState, separators: boolean[]): GameState {
  if (prevState.phase !== 'EXPLORING') return prevState;
  const nextSeps = [0, 1, 2, 3, 4].map((i) => Boolean(separators[i]));
  const nextMode = detectFormationPreset(nextSeps);
  const squadIds = separatorsToSquadIds(nextSeps, prevState.heroes.length);

  const state: GameState = {
    ...prevState,
    formationMode: nextMode,
    squadSeparators: nextSeps,
    heroes: prevState.heroes.map((h, idx) => ({
      ...h,
      squadId: squadIds[idx] ?? null,
      path: h.hp > 0 && h.command !== 'INSPECT' && h.command !== 'REST' ? [] : [...h.path],
    })),
    logs: [...prevState.logs],
    regroupSelecting: false,
  };
  recalculateSquadLeaders(state.heroes);
  setAlert(state, `🔄 パーティー編成変更：【${describeSeparators(nextSeps, state.heroes.length)}】`, 'INFO', 3.4);
  return state;
}

/** 探索中にキャラクターをドラッグ＆ドロップで並べ替えて所属グループを直感変更！ */
export function reorderHeroesInState(
  prevState: GameState,
  fromIdx: number,
  toIdx: number
): GameState {
  if (
    prevState.phase !== 'EXPLORING' ||
    fromIdx === toIdx ||
    fromIdx < 0 ||
    toIdx < 0 ||
    fromIdx >= prevState.heroes.length ||
    toIdx >= prevState.heroes.length
  ) {
    return prevState;
  }
  const reordered = prevState.heroes.map((h) => ({ ...h, path: [...h.path] }));
  const [moved] = reordered.splice(fromIdx, 1);
  reordered.splice(toIdx, 0, moved);

  const squadIds = separatorsToSquadIds(prevState.squadSeparators, reordered.length);
  reordered.forEach((h, idx) => {
    h.squadId = squadIds[idx] ?? null;
    if (h.hp > 0 && h.command !== 'INSPECT' && h.command !== 'REST') h.path = [];
  });
  recalculateSquadLeaders(reordered);

  const state: GameState = {
    ...prevState,
    heroes: reordered,
    logs: [...prevState.logs],
    regroupSelecting: false,
  };
  setAlert(
    state,
    `🔄 ${moved.name}の並びを移動！（現在: ${describeSeparators(state.squadSeparators, reordered.length)}）`,
    'INFO',
    3.2
  );
  return state;
}

/** 探索中に個別の勇者の所属班（単独 / A班 / B班 / C班）を自由に切り替える！ */
export function assignHeroSquad(
  prevState: GameState,
  heroId: string,
  squadId: SquadId
): GameState {
  if (prevState.phase !== 'EXPLORING') return prevState;
  const state: GameState = {
    ...prevState,
    formationMode: 'CUSTOM',
    heroes: prevState.heroes.map((h) => ({ ...h, path: [...h.path] })),
    logs: [...prevState.logs],
    regroupSelecting: false,
  };

  const target = state.heroes.find((h) => h.id === heroId);
  if (!target || target.hp <= 0) return state;

  target.squadId = squadId;
  target.path = [];
  if (target.command === 'REGROUP') {
    target.command = 'EXPLORE';
    target.regroupTargetHeroId = null;
  }
  recalculateSquadLeaders(state.heroes);

  const sqLabel = squadId ? `${squadId}班` : '単独行動';
  addLog(state, target.id, 'INFO', `🔄 編成変更！ここからは【${sqLabel}】で動きます！`);
  setAlert(
    state,
    `🔄 ${target.name}を【${sqLabel}】へ変更！（現在: ${describeSquadComposition(state.heroes)}）`,
    'INFO',
    3.5
  );
  return state;
}

export function issueBasicCommand(
  prevState: GameState,
  heroId: string,
  command: HeroCommand,
  regroupTargetHeroId?: string
): GameState {
  if (prevState.phase !== 'EXPLORING') return prevState;
  const state: GameState = {
    ...prevState,
    heroes: prevState.heroes.map((h) => ({ ...h, path: [...h.path] })),
    logs: [...prevState.logs],
    regroupSelecting: false,
  };

  const hero = state.heroes.find((h) => h.id === heroId);
  if (!hero || hero.hp <= 0) return state;

  hero.command = command;
  hero.assistingHeroId = null;
  hero.isRallied = false;

  if (command === 'EXPLORE') {
    hero.regroupTargetHeroId = null;
    hero.targetCell = null;
    hero.inspectProgress = 0;
    hero.restUntil = 0;
    hero.path = [];
    addLog(state, hero.id, 'INFO', `🚩 探索了解！${pickDialogue(hero.jobId, 'EXPLORE')}`);
  } else if (command === 'INSPECT') {
    hero.regroupTargetHeroId = null;
    hero.targetCell = null;
    hero.moveTarget = null;
    hero.moveProgress = 0;
    hero.path = [];
    hero.inspectProgress = 0;
    addLog(state, hero.id, 'INSPECT', `🔍 ${pickDialogue(hero.jobId, 'INSPECT')}`);
  } else if (command === 'REST') {
    hero.regroupTargetHeroId = null;
    hero.targetCell = null;
    hero.moveTarget = null;
    hero.moveProgress = 0;
    hero.path = [];
    hero.aiState = 'RESTING';
    hero.restUntil = state.elapsedSec + 12;
    addLog(state, hero.id, 'INFO', '⛺ 承知しました王様！ここで休憩して体力を回復します！');
  } else if (command === 'REGROUP' && regroupTargetHeroId) {
    const ally = state.heroes.find((h) => h.id === regroupTargetHeroId && h.hp > 0);
    if (!ally || ally.id === hero.id) return state;
    hero.regroupTargetHeroId = ally.id;
    hero.targetCell = null;
    hero.moveTarget = null;
    hero.moveProgress = 0;
    hero.path = findPathKnownMazeBFS(state.maze, hero.position, ally.position, 3200);
    addLog(state, hero.id, 'INFO', `🤝 ${ally.name}の元へ急ぎます！${pickDialogue(hero.jobId, 'REGROUP')}`);
  }

  return state;
}

export function issueMapTapMove(prevState: GameState, rawTarget: GridPos): GameState {
  if (prevState.phase !== 'EXPLORING') return prevState;
  if (!inBounds(rawTarget.x, rawTarget.y, prevState.maze.width)) return prevState;

  // 全員集合の目的地指定モード中は、マップ上の任意位置へ全員集合を発令！
  if (prevState.rallySelecting) {
    return castKingRallyAt(prevState, rawTarget);
  }

  const state: GameState = {
    ...prevState,
    heroes: prevState.heroes.map((h) => ({ ...h, path: [...h.path] })),
    logs: [...prevState.logs],
    mapOverlayOpen: false,
  };

  const targetIdx = tileIdx(rawTarget.x, rawTarget.y, state.maze.width);
  const targetSeen = state.maze.seen[targetIdx] > 0;
  const tappedTile = state.maze.tiles[targetIdx];
  const tappedKnownSuspicious =
    tappedTile === TILE_SUSPICIOUS_WALL &&
    (state.maze.suspiciousSpotted[targetIdx] === 1 || state.debugMode);

  let dest: GridPos | null = { ...rawTarget };
  if (targetSeen && !isWalkableTile(tappedTile)) {
    const adj = getWalkableNeighbors(state.maze, rawTarget);
    dest = adj[0] ?? null;
  }
  if (!dest) return state;

  const alive = state.heroes.filter((h) => h.hp > 0 && h.trappedUntil <= state.elapsedSec);
  if (alive.length === 0) return state;

  let chosen: Hero | undefined;
  if (state.mapAssignMode === 'SELECTED') {
    chosen = alive.find((h) => h.id === state.selectedHeroId) ?? alive[0];
  } else {
    chosen = [...alive].sort((a, b) => {
      const aScore = manhattanDist(a.position, dest!) + (a.aiState === 'COMBAT' ? 10 : 0);
      const bScore = manhattanDist(b.position, dest!) + (b.aiState === 'COMBAT' ? 10 : 0);
      return aScore - bScore;
    })[0];
  }
  if (!chosen) return state;

  if (tappedKnownSuspicious && manhattanDist(chosen.position, rawTarget) <= 1) {
    return issueBasicCommand(state, chosen.id, 'INSPECT');
  }

  const movers =
    chosen.squadId && chosen.isSquadLeader
      ? state.heroes.filter(
          (h) => h.hp > 0 && h.squadId === chosen!.squadId && h.trappedUntil <= state.elapsedSec
        )
      : [chosen];

  movers.forEach((m) => {
    m.command = 'MOVE_TO_CELL';
    m.targetCell = { ...dest! };
    m.regroupTargetHeroId = null;
    m.assistingHeroId = null;
    m.isRallied = false;
    m.moveTarget = null;
    m.moveProgress = 0;
    m.path = findPathKnownMazeBFS(state.maze, m.position, dest!, 4200);
  });

  const squadMsg = movers.length >= 2 ? `（${chosen.squadId}班 ${movers.length}名）` : '';
  addLog(
    state,
    chosen.id,
    'INFO',
    tappedKnownSuspicious
      ? `🚪 怪しい壁(${rawTarget.x},${rawTarget.y})へ向かいます！${squadMsg}`
      : `🗺️ 最短ルートで地点(${dest.x},${dest.y})へ向かいます！${squadMsg}`
  );
  setAlert(state, `🚩 ${chosen.name}${squadMsg}に地点(${dest.x},${dest.y})へ最短移動を指示！`, 'INFO', 3);
  return state;
}

/** マップ上の任意位置（省略時は選択中勇者の位置）へ全員集合を発令！ */
export function castKingRallyAt(prevState: GameState, targetPos?: GridPos): GameState {
  if (prevState.phase !== 'EXPLORING' || prevState.skills.rallyCooldown > 0) return prevState;

  const anchor = prevState.heroes.find((h) => h.id === prevState.selectedHeroId) ?? prevState.heroes[0];
  if (!anchor) return prevState;

  let dest: GridPos = targetPos ? { ...targetPos } : { ...anchor.position };
  if (!inBounds(dest.x, dest.y, prevState.maze.width)) return prevState;
  const destIdx = tileIdx(dest.x, dest.y, prevState.maze.width);
  if (prevState.maze.seen[destIdx] > 0 && !isWalkableTile(prevState.maze.tiles[destIdx])) {
    const adj = getWalkableNeighbors(prevState.maze, dest);
    if (adj.length > 0) dest = adj[0];
  }

  const state: GameState = {
    ...prevState,
    heroes: prevState.heroes.map((h) => ({ ...h, path: [...h.path] })),
    skills: { ...prevState.skills, rallyCooldown: prevState.skills.rallyMaxCooldown },
    logs: [...prevState.logs],
    regroupSelecting: false,
    rallySelecting: false,
    mapOverlayOpen: false,
    rallyActive: true,
    rallyTargetPos: { ...dest },
  };

  state.heroes.forEach((h) => {
    if (h.hp > 0 && h.trappedUntil <= state.elapsedSec) {
      if (samePos(h.position, dest)) {
        h.isRallied = false;
        return;
      }
      h.command = 'MOVE_TO_CELL';
      h.targetCell = { ...dest };
      h.regroupTargetHeroId = null;
      h.assistingHeroId = null;
      h.isRallied = true;
      h.moveTarget = null;
      h.moveProgress = 0;
      h.path = findPathKnownMazeBFS(state.maze, h.position, dest, 4200);
      h.aiState = 'REGROUPING';
      addLog(
        state,
        h.id,
        'INFO',
        targetPos
          ? `📣 全員集合！指定地点(${dest.x},${dest.y})へ急行します！`
          : `📣 全員集合！${anchor.name}の元へ急行します！`
      );
    }
  });

  setAlert(
    state,
    targetPos
      ? `📣 全員集合発令！指定地点(${dest.x},${dest.y})へ全員集結中！（キャンセル可）`
      : `📣 全員集合発令！${anchor.name}の元へ集結中（キャンセル可）`,
    'GOLD',
    4.5
  );
  return state;
}

export function castKingRally(prevState: GameState): GameState {
  return castKingRallyAt(prevState);
}

export function cancelKingRally(prevState: GameState): GameState {
  if (!prevState.rallyActive && !prevState.rallySelecting) return prevState;
  const state: GameState = {
    ...prevState,
    rallyActive: false,
    rallySelecting: false,
    rallyTargetPos: null,
    heroes: prevState.heroes.map((h) => {
      if (!h.isRallied) return { ...h, path: [...h.path] };
      return {
        ...h,
        isRallied: false,
        command: 'EXPLORE',
        targetCell: null,
        path: [],
        aiState: h.hp > 0 ? 'EXPLORING' : 'DEAD',
      };
    }),
    logs: [...prevState.logs],
  };

  state.heroes.forEach((h) => {
    if (h.hp > 0) addLog(state, h.id, 'INFO', '✖ 全員集合解除了解！元の探索に戻ります！');
  });
  setAlert(state, '✖ 全員集合をキャンセルしました！各自探索を再開！', 'INFO', 3.5);
  return state;
}

export function castKingRescue(prevState: GameState): GameState {
  if (
    prevState.phase !== 'EXPLORING' ||
    prevState.skills.rescueCooldown > 0 ||
    prevState.skills.rescueCharges <= 0
  ) {
    return prevState;
  }

  const state: GameState = {
    ...prevState,
    heroes: prevState.heroes.map((h) => ({ ...h, path: [...h.path] })),
    skills: {
      ...prevState.skills,
      rescueCooldown: prevState.skills.rescueMaxCooldown,
      rescueCharges: prevState.skills.rescueCharges - 1,
    },
    logs: [...prevState.logs],
    regroupSelecting: false,
  };

  let target = state.heroes.find((h) => h.id === state.selectedHeroId && h.hp > 0);
  if (!target) {
    target = [...state.heroes]
      .filter((h) => h.hp > 0)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }
  if (!target) return state;

  const heal = Math.round(target.maxHp * 0.54);
  target.hp = Math.min(target.maxHp, target.hp + heal);
  target.poisonTicks = 0;
  target.trappedUntil = 0;
  target.shieldUntil = state.elapsedSec + 5;
  target.mental = clamp(target.mental + 25, 0, 100);

  const nearEnemy = state.enemies.find(
    (e) => e.hp > 0 && manhattanDist(target!.position, e.position) <= 2
  );
  if (nearEnemy || target.isSos) {
    const escapePath = findPathKnownMazeBFS(state.maze, target.position, state.startPos, 200);
    const dest = escapePath[Math.min(3, escapePath.length - 1)] ?? getWalkableNeighbors(state.maze, target.position)[0];
    if (dest) {
      target.prevPosition = { ...target.position };
      target.position = { ...dest };
      target.moveTarget = null;
      target.moveProgress = 0;
      target.path = [];
      target.aiState = 'EXPLORING';
      target.command = 'EXPLORE';
      revealAroundHero(state, target);
    }
  }
  if (target.isSos) {
    resolveRescue(state, target, '王様の緊急救出');
  } else {
    addLog(state, target.id, 'INFO', `✨ 王様の「救う」！HP+${heal}＆緊急退避成功！`);
    setAlert(state, `✨ ${target.name}を救出＆回復！（HP+${heal}）`, 'GOLD', 4);
  }

  return state;
}

export function castKingEncourage(prevState: GameState): GameState {
  if (prevState.phase !== 'EXPLORING' || prevState.skills.encourageCooldown > 0) return prevState;

  const state: GameState = {
    ...prevState,
    maze: { ...prevState.maze },
    heroes: prevState.heroes.map((h) => ({ ...h, path: [...h.path] })),
    skills: { ...prevState.skills, encourageCooldown: prevState.skills.encourageMaxCooldown },
    logs: [...prevState.logs],
    regroupSelecting: false,
  };

  const target =
    state.heroes.find((h) => h.id === state.selectedHeroId && h.hp > 0) ??
    state.heroes.find((h) => h.hp > 0);
  if (!target) return state;

  const recipients = state.heroes.filter(
    (h) => h.hp > 0 && manhattanDist(h.position, target.position) <= 4
  );
  recipients.forEach((h) => {
    h.mental = clamp(h.mental + 48, 0, 100);
    h.encourageUntil = state.elapsedSec + 18;
    if (h.aiState === 'LOW_MENTAL_STALL') h.aiState = 'EXPLORING';
    addLog(
      state,
      h.id,
      'INFO',
      `🔥 ${pickDialogue(h.jobId, 'ENCOURAGED')}（18秒間 攻防+35%・速度+25%！）`
    );
  });

  const { maze } = state;
  let suspiciousCount = 0;
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const nx = target.position.x + dx;
      const ny = target.position.y + dy;
      if (!inBounds(nx, ny, maze.width)) continue;
      if (!hasLineOfSight(maze.tiles, maze.width, target.position, { x: nx, y: ny })) continue;
      const idx = tileIdx(nx, ny, maze.width);
      maze.scanUntil[idx] = state.elapsedSec + 18;
      if (maze.tiles[idx] === TILE_SUSPICIOUS_WALL) {
        maze.seen[idx] = SEEN_MAPPED;
        maze.suspiciousSpotted[idx] = 1;
        suspiciousCount += 1;
      }
    }
  }
  maze.renderVersion += 1;

  setAlert(
    state,
    suspiciousCount > 0
      ? `🔥 ${target.name}たちを鼓舞！18秒間 全ステ大幅強化(攻防+35%/速+25%)＆怪しい壁${suspiciousCount}箇所発見！`
      : `🔥 ${target.name}たちを鼓舞！18秒間 攻撃・防御+35%＆移動・攻撃速度UP！`,
    'GOLD',
    5
  );
  return state;
}

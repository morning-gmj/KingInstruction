import {
  EnemyEntity,
  EnemySpriteId,
  GridPos,
  MapPattern,
  MazeData,
  MazeEvent,
  RoomType,
  SEEN_MAPPED,
  SEEN_VISITED,
  TILE_FLOOR,
  TILE_HIDDEN_PASSAGE,
  TILE_SUSPICIOUS_WALL,
  TILE_WALL,
  TrapKind,
} from './types';

export const GRID_SIZE = 100;
export const START_POS: GridPos = { x: 50, y: 80 };

export function posKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function tileIdx(x: number, y: number, width = GRID_SIZE): number {
  return y * width + x;
}

export function inBounds(x: number, y: number, size = GRID_SIZE): boolean {
  return x >= 0 && x < size && y >= 0 && y < size;
}

export function isWalkableTile(tile: number): boolean {
  return tile === TILE_FLOOR || tile === TILE_HIDDEN_PASSAGE;
}

/**
 * 厳密な視線判定（Line of Sight）。
 * from から to までの直線上に、壁（WALL / SUSPICIOUS_WALL）があれば視線を遮断する。
 * - 終点 to 自体が壁の場合：途中に遮る壁がなければ「その壁の面は見えている」として true。
 * - 壁の向こう側（裏側）にある床や壁はすべて false（マップに反映しない）。
 * - 斜め角抜け防止：斜めに1歩進むとき、縦横2マスが両方壁なら視線を遮断する。
 */
export function hasLineOfSight(
  tiles: Uint8Array,
  size: number,
  from: GridPos,
  to: GridPos
): boolean {
  if (from.x === to.x && from.y === to.y) return true;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 2;

  let prevX = from.x;
  let prevY = from.y;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(from.x + dx * t);
    const cy = Math.round(from.y + dy * t);

    if (cx === prevX && cy === prevY) continue;

    // 斜め角抜け防止：縦横両方が壁なら角の向こうは見えない
    if (cx !== prevX && cy !== prevY) {
      const side1Walkable =
        inBounds(cx, prevY, size) && isWalkableTile(tiles[tileIdx(cx, prevY, size)]);
      const side2Walkable =
        inBounds(prevX, cy, size) && isWalkableTile(tiles[tileIdx(prevX, cy, size)]);
      if (!side1Walkable && !side2Walkable) {
        return false;
      }
    }

    // 終点に到達したら、終点自体は（壁でも床でも）視認可能
    if (cx === to.x && cy === to.y) {
      return true;
    }

    // 中間タイルが壁なら視線を遮断
    if (!inBounds(cx, cy, size) || !isWalkableTile(tiles[tileIdx(cx, cy, size)])) {
      return false;
    }

    prevX = cx;
    prevY = cy;
  }

  return true;
}

export function manhattanDist(a: GridPos, b: GridPos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

interface EnemyTemplate {
  name: string;
  emoji: string;
  spriteId: EnemySpriteId;
  hp: number;
  atk: number;
  def: number;
  isStrong: boolean;
}

const TIER1_ENEMIES: EnemyTemplate[] = [
  { name: 'ゴブリン精鋭兵', emoji: '👺', spriteId: 'goblin', hp: 86, atk: 17, def: 4, isStrong: false },
  { name: 'コボルド斥候兵', emoji: '🦊', spriteId: 'kobold', hp: 84, atk: 19, def: 4, isStrong: false },
  { name: 'ヴェノムスライム', emoji: '🟣', spriteId: 'slime', hp: 82, atk: 16, def: 4, isStrong: false },
  { name: 'スケルトン歩兵', emoji: '💀', spriteId: 'skeleton', hp: 92, atk: 18, def: 5, isStrong: false },
  { name: 'オークバーサーカー', emoji: '👹', spriteId: 'orc', hp: 102, atk: 20, def: 4, isStrong: false },
  { name: 'ファントム亡霊', emoji: '👻', spriteId: 'ghost', hp: 78, atk: 19, def: 3, isStrong: false },
  { name: 'ヴェノムアラクネ', emoji: '🕷️', spriteId: 'spider', hp: 88, atk: 18, def: 4, isStrong: false },
];

const TIER2_ENEMIES: EnemyTemplate[] = [
  { name: 'スケルトンナイト', emoji: '💀', spriteId: 'skeleton', hp: 122, atk: 22, def: 6, isStrong: false },
  { name: '呪いの重装鎧', emoji: '🛡️', spriteId: 'armor', hp: 136, atk: 21, def: 8, isStrong: false },
  { name: 'ヘルハウンド', emoji: '🐺', spriteId: 'wolf', hp: 126, atk: 24, def: 6, isStrong: false },
  { name: 'オブシディアン・ガーゴイル', emoji: '🦇', spriteId: 'gargoyle', hp: 132, atk: 23, def: 8, isStrong: false },
  { name: '呪いのマミーロード', emoji: '🧻', spriteId: 'mummy', hp: 142, atk: 23, def: 7, isStrong: false },
  { name: '黒鉄ゴーレム', emoji: '🗿', spriteId: 'golem', hp: 164, atk: 24, def: 11, isStrong: false },
  { name: '深緑のメデューサ', emoji: '🐍', spriteId: 'medusa', hp: 124, atk: 25, def: 6, isStrong: false },
  { name: '魅惑のサキュバス', emoji: '💋', spriteId: 'succubus', hp: 128, atk: 24, def: 6, isStrong: false },
  { name: '暴風ワイバーン', emoji: '🐲', spriteId: 'wyvern', hp: 144, atk: 26, def: 7, isStrong: false },
];

const TIER3_ENEMIES: EnemyTemplate[] = [
  { name: '黒騎士ガーディアン', emoji: '⚔️', spriteId: 'dark_knight', hp: 200, atk: 30, def: 10, isStrong: true },
  { name: '魔王軍・魔導将', emoji: '👿', spriteId: 'mage_lord', hp: 188, atk: 32, def: 8, isStrong: true },
  { name: '深淵ミノタウロス', emoji: '🐂', spriteId: 'minotaur', hp: 222, atk: 33, def: 9, isStrong: true },
  { name: 'ブラッドヴァンパイア伯爵', emoji: '🧛', spriteId: 'vampire', hp: 196, atk: 31, def: 8, isStrong: true },
  { name: '深淵のリッチ王', emoji: '💀', spriteId: 'lich', hp: 192, atk: 33, def: 8, isStrong: true },
  { name: '三頭犬ケルベロス', emoji: '🐺', spriteId: 'cerberus', hp: 214, atk: 34, def: 9, isStrong: true },
  { name: '死神グリムリーパー', emoji: '💀', spriteId: 'reaper', hp: 205, atk: 36, def: 8, isStrong: true },
  { name: '深淵のクラーケン', emoji: '🐙', spriteId: 'kraken', hp: 228, atk: 32, def: 10, isStrong: true },
  { name: '狂獣キメラ', emoji: '🦁', spriteId: 'chimera', hp: 218, atk: 35, def: 9, isStrong: true },
];

const TIER4_GUARD_ENEMIES: EnemyTemplate[] = [
  { name: '紅蓮デスナイト', emoji: '⚔️', spriteId: 'dark_knight', hp: 264, atk: 37, def: 12, isStrong: true },
  { name: '魔王親衛・魔導卿', emoji: '👿', spriteId: 'mage_lord', hp: 248, atk: 39, def: 10, isStrong: true },
  { name: '魔王親衛ドラゴン', emoji: '🐉', spriteId: 'dragon', hp: 292, atk: 41, def: 12, isStrong: true },
  { name: '魔王親衛ベヒーモス', emoji: '🐗', spriteId: 'behemoth', hp: 305, atk: 40, def: 13, isStrong: true },
  { name: '漆黒ダークフェニックス', emoji: '🦅', spriteId: 'phoenix', hp: 278, atk: 42, def: 11, isStrong: true },
  { name: '深淵のヒドラ', emoji: '🐉', spriteId: 'hydra', hp: 318, atk: 39, def: 12, isStrong: true },
  { name: '漆黒の堕天使セラフ', emoji: '🪽', spriteId: 'fallen_angel', hp: 296, atk: 44, def: 12, isStrong: true },
  { name: '古神タイタン・コロッサス', emoji: '🗿', spriteId: 'titan', hp: 340, atk: 42, def: 15, isStrong: true },
];

/**
 * 魔王の玉座からの距離に応じた危険度ティア(1〜4)で敵を生成する。
 * 魔王に近いほど敵が強大になる！
 */
export function computeBossProximityTier(distToBoss: number, forceStrong: boolean): 1 | 2 | 3 | 4 {
  if (distToBoss <= 9) return 4;
  if (distToBoss <= 17) return forceStrong ? 4 : 3;
  if (distToBoss <= 28) return forceStrong ? 3 : 2;
  return forceStrong ? 3 : 1;
}

export function createEnemyForRoom(
  type: RoomType,
  idSuffix: string,
  distToBoss = 30,
  spawnPos: GridPos = { x: 50, y: 50 },
  dungeonLevel = 1
): EnemyEntity | null {
  // ダンジョンレベル上昇に応じた敵のインフレ強化！
  const lvScale = 1 + (Math.max(1, dungeonLevel) - 1) * 0.28;
  const lvTag = dungeonLevel > 1 ? `Lv.${dungeonLevel} ` : '';

  if (type === 'MIMIC') {
    const tier = computeBossProximityTier(distToBoss, true);
    const scale = (tier === 4 ? 1.35 : tier === 3 ? 1.15 : 1.0) * lvScale;
    const hp = Math.round(162 * scale);
    return {
      id: `mimic_${idSuffix}`,
      name: `${lvTag}${tier >= 4 ? '王家の呪いミミック' : '貪欲ミミック'}`,
      emoji: '🧰',
      spriteId: 'mimic',
      tier,
      hp,
      maxHp: hp,
      atk: Math.round(28 * scale),
      def: Math.round(8 * scale),
      isStrong: true,
      isMimic: true,
      attackCooldown: 1.85,
      position: { ...spawnPos },
      homePos: { ...spawnPos },
      moveTarget: null,
      moveProgress: 0,
      moveCooldown: 99,
      canMove: false,
      inCombat: false,
      encountered: false,
    };
  }

  if (type !== 'ENEMY' && type !== 'STRONG_ENEMY') return null;

  const tier = computeBossProximityTier(distToBoss, type === 'STRONG_ENEMY');
  const pool =
    tier === 4
      ? TIER4_GUARD_ENEMIES
      : tier === 3
      ? TIER3_ENEMIES
      : tier === 2
      ? TIER2_ENEMIES
      : TIER1_ENEMIES;

  const t = pool[Math.floor(Math.random() * pool.length)];
  const tierPrefix = tier === 4 ? '【親衛】' : tier === 3 ? '【精鋭】' : '';
  const scaledHp = Math.round(t.hp * lvScale);

  return {
    id: `enemy_${tier}_${idSuffix}`,
    name: `${lvTag}${tierPrefix}${t.name}`,
    emoji: t.emoji,
    spriteId: t.spriteId,
    tier,
    hp: scaledHp,
    maxHp: scaledHp,
    atk: Math.round(t.atk * lvScale),
    def: Math.round(t.def * (1 + (dungeonLevel - 1) * 0.2)),
    isStrong: t.isStrong || tier >= 3,
    isMimic: false,
    attackCooldown: tier >= 3 ? 1.95 : 2.1,
    position: { ...spawnPos },
    homePos: { ...spawnPos },
    moveTarget: null,
    moveProgress: 0,
    moveCooldown: 0.6 + Math.random() * 1.4,
    canMove: true,
    inCombat: false,
    encountered: false,
  };
}

interface RoomRect {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export function generateMaze100(pattern: MapPattern, dungeonLevel = 1): {
  maze: MazeData;
  enemies: EnemyEntity[];
  startPos: GridPos;
  demonLordPos: GridPos;
} {
  const size = GRID_SIZE;
  const tiles = new Uint8Array(size * size);
  const seen = new Uint8Array(size * size);
  const suspiciousSpotted = new Uint8Array(size * size);
  const scanUntil = new Float32Array(size * size);

  const setTile = (x: number, y: number, val: number) => {
    if (x > 1 && x < size - 2 && y > 1 && y < size - 2) {
      tiles[tileIdx(x, y, size)] = val;
    }
  };
  const getTile = (x: number, y: number) =>
    inBounds(x, y, size) ? tiles[tileIdx(x, y, size)] : TILE_WALL;

  // 1. スタート広間 (50, 80)
  const rooms: RoomRect[] = [];
  const startRoom: RoomRect = { x: 48, y: 78, w: 5, h: 5, cx: 50, cy: 80 };
  rooms.push(startRoom);
  for (let y = startRoom.y; y < startRoom.y + startRoom.h; y++) {
    for (let x = startRoom.x; x < startRoom.x + startRoom.w; x++) {
      setTile(x, y, TILE_FLOOR);
    }
  }

  // 2. 100×100 全域に石室配置
  const roomAttempts = pattern === 'BALANCED' ? 320 : 240;
  for (let i = 0; i < roomAttempts; i++) {
    const rw = pattern === 'BALANCED' ? 3 + Math.floor(Math.random() * 5) : 3 + Math.floor(Math.random() * 4);
    const rh = pattern === 'BALANCED' ? 3 + Math.floor(Math.random() * 5) : 3 + Math.floor(Math.random() * 4);
    const rx = 3 + Math.floor(Math.random() * ((size - rw - 6) / 2)) * 2;
    const ry = 3 + Math.floor(Math.random() * ((size - rh - 6) / 2)) * 2;

    let overlaps = false;
    for (const r of rooms) {
      if (
        rx <= r.x + r.w + 2 &&
        rx + rw + 2 >= r.x &&
        ry <= r.y + r.h + 2 &&
        ry + rh + 2 >= r.y
      ) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    const rect: RoomRect = {
      x: rx,
      y: ry,
      w: rw,
      h: rh,
      cx: rx + Math.floor(rw / 2),
      cy: ry + Math.floor(rh / 2),
    };
    rooms.push(rect);
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        setTile(x, y, TILE_FLOOR);
      }
    }
  }

  // 3. 迷路通路の穴掘り
  const dirs = [
    { x: 0, y: -2 },
    { x: 0, y: 2 },
    { x: -2, y: 0 },
    { x: 2, y: 0 },
  ];

  for (let sy = 3; sy < size - 3; sy += 2) {
    for (let sx = 3; sx < size - 3; sx += 2) {
      if (getTile(sx, sy) !== TILE_WALL) continue;
      const stack: GridPos[] = [{ x: sx, y: sy }];
      setTile(sx, sy, TILE_FLOOR);

      while (stack.length > 0) {
        const curr = stack[stack.length - 1];
        const shuffled = [...dirs].sort(() => Math.random() - 0.5);
        let carved = false;
        for (const d of shuffled) {
          const nx = curr.x + d.x;
          const ny = curr.y + d.y;
          if (nx > 2 && nx < size - 3 && ny > 2 && ny < size - 3 && getTile(nx, ny) === TILE_WALL) {
            setTile(curr.x + d.x / 2, curr.y + d.y / 2, TILE_FLOOR);
            setTile(nx, ny, TILE_FLOOR);
            stack.push({ x: nx, y: ny });
            carved = true;
            break;
          }
        }
        if (!carved) stack.pop();
      }
    }
  }

  // 4. 部屋接続＋怪しい壁配置
  const suspiciousWallHints: Record<string, string> = {};
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    const borderCandidates: GridPos[] = [];
    for (let x = r.x; x < r.x + r.w; x++) {
      if (getTile(x, r.y - 1) === TILE_WALL && getTile(x, r.y - 2) === TILE_FLOOR) {
        borderCandidates.push({ x, y: r.y - 1 });
      }
      if (getTile(x, r.y + r.h) === TILE_WALL && getTile(x, r.y + r.h + 1) === TILE_FLOOR) {
        borderCandidates.push({ x, y: r.y + r.h });
      }
    }
    for (let y = r.y; y < r.y + r.h; y++) {
      if (getTile(r.x - 1, y) === TILE_WALL && getTile(r.x - 2, y) === TILE_FLOOR) {
        borderCandidates.push({ x: r.x - 1, y });
      }
      if (getTile(r.x + r.w, y) === TILE_WALL && getTile(r.x + r.w + 1, y) === TILE_FLOOR) {
        borderCandidates.push({ x: r.x + r.w, y });
      }
    }

    const shuffledBorders = borderCandidates.sort(() => Math.random() - 0.5);
    const doorCount = i === 0 ? 4 : pattern === 'BALANCED' ? 2 : 1;
    shuffledBorders.slice(0, doorCount).forEach((p) => setTile(p.x, p.y, TILE_FLOOR));

    if (shuffledBorders.length > doorCount && Math.random() < (pattern === 'MAZE' ? 0.65 : 0.48)) {
      const secret = shuffledBorders[doorCount];
      setTile(secret.x, secret.y, TILE_SUSPICIOUS_WALL);
      suspiciousWallHints[posKey(secret.x, secret.y)] = '壁の向こうから強い魔力と宝の気配……隠し通路だ！';
    }
  }

  // 5. 通路ループ＆怪しい壁ショートカット
  const loopRate = pattern === 'BALANCED' ? 0.065 : 0.035;
  const suspiciousRate = pattern === 'MAZE' ? 0.055 : 0.032;

  for (let y = 4; y < size - 4; y++) {
    for (let x = 4; x < size - 4; x++) {
      if (getTile(x, y) !== TILE_WALL) continue;
      const horizConnect =
        getTile(x - 1, y) === TILE_FLOOR &&
        getTile(x + 1, y) === TILE_FLOOR &&
        getTile(x, y - 1) === TILE_WALL &&
        getTile(x, y + 1) === TILE_WALL;
      const vertConnect =
        getTile(x, y - 1) === TILE_FLOOR &&
        getTile(x, y + 1) === TILE_FLOOR &&
        getTile(x - 1, y) === TILE_WALL &&
        getTile(x + 1, y) === TILE_WALL;

      if (horizConnect || vertConnect) {
        const r = Math.random();
        if (r < loopRate) setTile(x, y, TILE_FLOOR);
        else if (r < loopRate + suspiciousRate) {
          setTile(x, y, TILE_SUSPICIOUS_WALL);
          suspiciousWallHints[posKey(x, y)] = '不自然なヒビが入った石壁だ……調べれば道が開くぞ！';
        }
      }
    }
  }

  for (let d = 1; d <= 4; d++) {
    setTile(START_POS.x, START_POS.y - 2 - d, TILE_FLOOR);
    setTile(START_POS.x - 2 - d, START_POS.y, TILE_FLOOR);
    setTile(START_POS.x + 2 + d, START_POS.y, TILE_FLOOR);
  }

  // スタート近くに怪しい壁をいくつか保証配置
  const nearSuspiciousCandidates: GridPos[] = [];
  for (let y = START_POS.y - 12; y <= START_POS.y + 4; y++) {
    for (let x = START_POS.x - 12; x <= START_POS.x + 12; x++) {
      if (getTile(x, y) === TILE_WALL) {
        const h =
          getTile(x - 1, y) === TILE_FLOOR &&
          getTile(x + 1, y) === TILE_FLOOR &&
          getTile(x, y - 1) === TILE_WALL &&
          getTile(x, y + 1) === TILE_WALL;
        const v =
          getTile(x, y - 1) === TILE_FLOOR &&
          getTile(x, y + 1) === TILE_FLOOR &&
          getTile(x - 1, y) === TILE_WALL &&
          getTile(x + 1, y) === TILE_WALL;
        if (h || v) nearSuspiciousCandidates.push({ x, y });
      }
    }
  }
  nearSuspiciousCandidates
    .sort(() => Math.random() - 0.5)
    .slice(0, 4)
    .forEach((p) => {
      setTile(p.x, p.y, TILE_SUSPICIOUS_WALL);
      suspiciousWallHints[posKey(p.x, p.y)] = '壁に古代の紋章が刻まれている……調べれば隠し通路＆武装が手に入る！';
    });

  // 6. スタート地点からの到達可能床 BFS
  const distMap = new Int32Array(size * size).fill(-1);
  const qx = new Int16Array(size * size);
  const qy = new Int16Array(size * size);
  let head = 0;
  let tail = 0;
  distMap[tileIdx(START_POS.x, START_POS.y, size)] = 0;
  qx[tail] = START_POS.x;
  qy[tail] = START_POS.y;
  tail++;

  const reachableFloors: Array<{ x: number; y: number; dist: number }> = [];
  const stepDirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (head < tail) {
    const cx = qx[head];
    const cy = qy[head];
    head++;
    const cd = distMap[tileIdx(cx, cy, size)];
    reachableFloors.push({ x: cx, y: cy, dist: cd });

    for (const [dx, dy] of stepDirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny, size)) continue;
      const nIdx = tileIdx(nx, ny, size);
      if (distMap[nIdx] !== -1) continue;
      if (!isWalkableTile(tiles[nIdx])) continue;
      distMap[nIdx] = cd + 1;
      qx[tail] = nx;
      qy[tail] = ny;
      tail++;
    }
  }

  // 7. 魔王の玉座を北奥（歩数 32〜50）に配置
  const bossCandidates = reachableFloors.filter(
    (p) => p.dist >= 32 && p.dist <= 50 && p.y < START_POS.y - 14
  );
  const fallbackBoss = reachableFloors.filter((p) => p.dist >= 24 && p.dist <= 56);
  const bossPickPool =
    bossCandidates.length > 0
      ? bossCandidates
      : fallbackBoss.length > 0
      ? fallbackBoss
      : reachableFloors;
  const bossPick = bossPickPool[Math.floor(Math.random() * bossPickPool.length)];
  const demonLordPos: GridPos = { x: bossPick.x, y: bossPick.y };

  // 8. 敵・強敵・宝箱・ミミック・罠の配置（敵を大幅増量＆魔王距離に応じた強化！）
  const events: Record<string, MazeEvent> = {};
  events[posKey(START_POS.x, START_POS.y)] = {
    x: START_POS.x,
    y: START_POS.y,
    name: '魔王城大門エントランス',
    type: 'START',
    inspected: true,
    cleared: true,
    trapDisarmed: true,
    hiddenDiscovered: true,
    enemy: null,
  };
  events[posKey(demonLordPos.x, demonLordPos.y)] = {
    x: demonLordPos.x,
    y: demonLordPos.y,
    name: '魔王の玉座',
    type: 'DEMON_LORD',
    inspected: false,
    cleared: false,
    trapDisarmed: false,
    hiddenDiscovered: false,
    enemy: null,
  };

  const shuffledFloors = reachableFloors
    .filter((p) => p.dist >= 4 && !(p.x === demonLordPos.x && p.y === demonLordPos.y))
    .sort(() => Math.random() - 0.5);

  const placedPoints: GridPos[] = [START_POS, demonLordPos];
  const enemies: EnemyEntity[] = [];
  const tryPlace = (
    type: RoomType,
    count: number,
    minDistFromStart: number,
    minSpacing: number,
    maxDistToBoss = 999
  ) => {
    let placed = 0;
    for (const p of shuffledFloors) {
      if (placed >= count) break;
      if (p.dist < minDistFromStart) continue;
      const distBoss = manhattanDist(p, demonLordPos);
      if (distBoss > maxDistToBoss) continue;
      const k = posKey(p.x, p.y);
      if (events[k]) continue;
      if (placedPoints.some((o) => manhattanDist(o, p) < minSpacing)) continue;

      if (type === 'ENEMY' || type === 'STRONG_ENEMY' || type === 'MIMIC') {
        const enemy = createEnemyForRoom(
          type,
          `${p.x}_${p.y}`,
          distBoss,
          { x: p.x, y: p.y },
          dungeonLevel
        );
        if (enemy) {
          enemies.push(enemy);
          placedPoints.push({ x: p.x, y: p.y });
          placed++;
        }
        continue;
      }

      const trapKinds: TrapKind[] = ['TELEPORT', 'POISON', 'WIND', 'SNARE'];
      const chosenTrap: TrapKind | undefined =
        type === 'TRAP'
          ? trapKinds[Math.floor(Math.random() * trapKinds.length)]
          : undefined;

      events[k] = {
        x: p.x,
        y: p.y,
        name:
          type === 'TREASURE'
            ? '武具宝物庫'
            : chosenTrap === 'TELEPORT'
            ? '強制転移の魔法陣'
            : chosenTrap === 'POISON'
            ? '猛毒ガスの罠床'
            : chosenTrap === 'WIND'
            ? '暴風吹き飛ばし床'
            : '鉄の拘束トラップ',
        type,
        trapKind: chosenTrap,
        inspected: false,
        cleared: false,
        trapDisarmed: false,
        hiddenDiscovered: false,
        enemy: null,
      };
      placedPoints.push({ x: p.x, y: p.y });
      placed++;
    }
  };

  // 魔王玉座の近傍(距離10以内)に親衛隊の強敵を優先的に濃密配置！
  tryPlace('STRONG_ENEMY', 10, 12, 3, 10);

  if (pattern === 'BALANCED') {
    tryPlace('ENEMY', 82, 5, 3);
    tryPlace('STRONG_ENEMY', 26, 12, 5);
    tryPlace('TREASURE', 48, 4, 4);
    tryPlace('MIMIC', 16, 10, 5);
    tryPlace('TRAP', 30, 7, 5);
  } else {
    tryPlace('ENEMY', 68, 5, 3);
    tryPlace('STRONG_ENEMY', 30, 10, 4);
    tryPlace('TREASURE', 40, 4, 4);
    tryPlace('MIMIC', 22, 9, 4);
    tryPlace('TRAP', 46, 7, 4);
  }

  // 初期視界（スタート地点から視線が届く範囲＝エントランス広間と周囲の壁までのみ開示！）
  let visitedCount = 0;
  let mappedWallsCount = 0;
  for (let y = START_POS.y - 4; y <= START_POS.y + 4; y++) {
    for (let x = START_POS.x - 4; x <= START_POS.x + 4; x++) {
      if (!inBounds(x, y, size)) continue;
      if (!hasLineOfSight(tiles, size, START_POS, { x, y })) continue;
      const idx = tileIdx(x, y, size);
      if (isWalkableTile(tiles[idx])) {
        if (Math.abs(x - START_POS.x) <= 2 && Math.abs(y - START_POS.y) <= 2) {
          seen[idx] = SEEN_VISITED;
          visitedCount++;
        } else {
          seen[idx] = SEEN_MAPPED;
        }
      } else {
        seen[idx] = SEEN_MAPPED;
        mappedWallsCount++;
      }
    }
  }

  const maze: MazeData = {
    width: size,
    height: size,
    tiles,
    seen,
    suspiciousSpotted,
    scanUntil,
    totalWalkable: reachableFloors.length,
    visitedCount,
    mappedWallsCount,
    events,
    suspiciousWallHints,
    renderVersion: 1,
  };

  return { maze, enemies, startPos: { ...START_POS }, demonLordPos };
}

/**
 * Fog of War（霧）ベースの最短経路探索（BFS）。
 * - すでに発見して壁と判明しているタイル（seen > 0 かつ 壁）だけは避ける。
 * - まだ見えていない霧の中のタイル（seen === 0）は「通行可能（壁がない）」と仮定して
 *   最短距離の導線を引く！
 * - 実際に進んで壁を発見したら、その時点で再度この関数を呼んで新しい迂回ルートへ切り替える！
 */
export function findPathKnownMazeBFS(
  maze: MazeData,
  from: GridPos,
  to: GridPos,
  maxNodes = 4200
): GridPos[] {
  if (from.x === to.x && from.y === to.y) return [];
  const size = maze.width;
  const total = size * size;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue = new Int32Array(maxNodes + 16);

  const startIdx = tileIdx(from.x, from.y, size);
  const goalIdx = tileIdx(to.x, to.y, size);
  visited[startIdx] = 1;
  let head = 0;
  let tail = 0;
  queue[tail++] = startIdx;

  let closestIdx = startIdx;
  let closestDist = manhattanDist(from, to);

  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  let found = false;
  while (head < tail && tail < maxNodes) {
    const curr = queue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }
    const cx = curr % size;
    const cy = (curr / size) | 0;

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny, size)) continue;
      // 外周枠2マスだけは越えない
      if (nx <= 1 || nx >= size - 2 || ny <= 1 || ny >= size - 2) continue;
      const nIdx = tileIdx(nx, ny, size);
      if (visited[nIdx]) continue;

      // 既知の壁だけは通らない。未発見(seen === 0)の霧は壁があっても突き抜ける最短導線を引く！
      const isKnownWall = maze.seen[nIdx] > 0 && !isWalkableTile(maze.tiles[nIdx]);
      if (isKnownWall) continue;

      visited[nIdx] = 1;
      parent[nIdx] = curr;
      const d = Math.abs(nx - to.x) + Math.abs(ny - to.y);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = nIdx;
      }
      if (tail < maxNodes) queue[tail++] = nIdx;
    }
  }

  const endIdx = found ? goalIdx : closestIdx;
  if (endIdx === startIdx) return [];

  const path: GridPos[] = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    path.push({ x: trace % size, y: (trace / size) | 0 });
    trace = parent[trace];
  }
  path.reverse();
  return path;
}

export function findPathBFS(
  maze: MazeData,
  from: GridPos,
  to: GridPos,
  maxNodes = 2600
): GridPos[] {
  if (from.x === to.x && from.y === to.y) return [];
  const size = maze.width;
  const total = size * size;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue = new Int32Array(maxNodes + 16);

  const startIdx = tileIdx(from.x, from.y, size);
  const goalIdx = tileIdx(to.x, to.y, size);
  visited[startIdx] = 1;
  let head = 0;
  let tail = 0;
  queue[tail++] = startIdx;

  let closestIdx = startIdx;
  let closestDist = manhattanDist(from, to);

  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  let found = false;
  while (head < tail && tail < maxNodes) {
    const curr = queue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }
    const cx = curr % size;
    const cy = (curr / size) | 0;

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny, size)) continue;
      const nIdx = tileIdx(nx, ny, size);
      if (visited[nIdx]) continue;
      if (!isWalkableTile(maze.tiles[nIdx])) continue;

      visited[nIdx] = 1;
      parent[nIdx] = curr;
      const d = Math.abs(nx - to.x) + Math.abs(ny - to.y);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = nIdx;
      }
      if (tail < maxNodes) queue[tail++] = nIdx;
    }
  }

  const endIdx = found ? goalIdx : closestIdx;
  if (endIdx === startIdx) return [];

  const path: GridPos[] = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    path.push({ x: trace % size, y: (trace / size) | 0 });
    trace = parent[trace];
  }
  path.reverse();
  return path;
}

export function findNearestUnvisitedPath(
  maze: MazeData,
  from: GridPos,
  avoidPositions: GridPos[],
  preferNorth = false,
  maxNodes = 1400
): GridPos[] {
  const size = maze.width;
  const total = size * size;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue = new Int32Array(maxNodes + 16);

  const startIdx = tileIdx(from.x, from.y, size);
  visited[startIdx] = 1;
  let head = 0;
  let tail = 0;
  queue[tail++] = startIdx;

  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ].sort(() => Math.random() - 0.5);
  if (preferNorth) dirs.sort((a, b) => a[1] - b[1]);

  let bestTarget = -1;
  let bestScore = -9999;

  while (head < tail && tail < maxNodes) {
    const curr = queue[head++];
    const cx = curr % size;
    const cy = (curr / size) | 0;

    if (curr !== startIdx && maze.seen[curr] !== SEEN_VISITED) {
      let minAllyDist = 999;
      for (const ap of avoidPositions) {
        const d = Math.abs(ap.x - cx) + Math.abs(ap.y - cy);
        if (d < minAllyDist) minAllyDist = d;
      }
      const stepDist = Math.abs(cx - from.x) + Math.abs(cy - from.y);
      const score =
        Math.min(minAllyDist, 14) * 2.2 -
        stepDist * 1.1 +
        (preferNorth ? (from.y - cy) * 0.4 : 0) +
        Math.random() * 4;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = curr;
      }
      if (head > 120 && bestTarget !== -1) break;
    }

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny, size)) continue;
      const nIdx = tileIdx(nx, ny, size);
      if (visited[nIdx]) continue;
      if (!isWalkableTile(maze.tiles[nIdx])) continue;

      visited[nIdx] = 1;
      parent[nIdx] = curr;
      if (tail < maxNodes) queue[tail++] = nIdx;
    }
  }

  if (bestTarget === -1) return [];
  const path: GridPos[] = [];
  let trace = bestTarget;
  while (trace !== -1 && trace !== startIdx) {
    path.push({ x: trace % size, y: (trace / size) | 0 });
    trace = parent[trace];
  }
  path.reverse();
  return path.slice(0, 10);
}

export function findAdjacentSuspiciousWalls(maze: MazeData, pos: GridPos, radius = 1): GridPos[] {
  const res: GridPos[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const nx = pos.x + dx;
      const ny = pos.y + dy;
      if (!inBounds(nx, ny, maze.width)) continue;
      if (maze.tiles[tileIdx(nx, ny, maze.width)] === TILE_SUSPICIOUS_WALL) {
        res.push({ x: nx, y: ny });
      }
    }
  }
  return res;
}

export function getDirectionLabel(from: GridPos, to: GridPos): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const ns = dy < 0 ? '北' : dy > 0 ? '南' : '';
  const ew = dx > 0 ? '東' : dx < 0 ? '西' : '';
  if (!ns && !ew) return 'すぐ目の前';
  return `${ns}${ew}`;
}

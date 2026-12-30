import { EnemySpriteId, FacingDir, Hero, JobId } from './types';

export type ActionPose = 'idle' | 'attack' | 'inspect' | 'pinch';

export const BG_ASSETS = {
  corridor: '/assets/bg/dungeon_corridor.jpg',
  combat: '/assets/bg/dungeon_combat.jpg',
  miasma: '/assets/bg/dungeon_miasma.jpg',
  throne: '/assets/bg/boss_throne.jpg',
  entrance: '/assets/castle_entrance.svg',
} as const;

const PNG_JOBS = new Set<JobId>(['HERO', 'KNIGHT', 'MAGE', 'PRIEST', 'SCHOLAR', 'BARD']);

export function getHeroSpriteUrl(jobId: JobId, pose: ActionPose): string {
  const ext = PNG_JOBS.has(jobId) ? 'png' : 'svg';
  return `/assets/chars/${jobId.toLowerCase()}_${pose}.${ext}`;
}

/**
 * 進行方向（UP / DOWN / LEFT / RIGHT）に合わせた専用グラフィックを返す！
 * - 移動・探索時(pose='idle'): 上(背面SVG) / 下(正面SVG) / 右(右向3/4) / 左(左向反転3/4)
 * - 戦闘・精査・ピンチ時: アクションポーズ（左向きの場合は反転）
 */
export function getHeroDirectionalSprite(
  jobId: JobId,
  pose: ActionPose,
  facing: FacingDir = 'RIGHT'
): { url: string; flipX: boolean } {
  const key = jobId.toLowerCase();
  if (pose === 'idle') {
    if (facing === 'UP') return { url: `/assets/chars/${key}_up.svg`, flipX: false };
    if (facing === 'DOWN') return { url: `/assets/chars/${key}_down.svg`, flipX: false };
    if (facing === 'LEFT') return { url: getHeroSpriteUrl(jobId, 'idle'), flipX: true };
    return { url: getHeroSpriteUrl(jobId, 'idle'), flipX: false };
  }
  return { url: getHeroSpriteUrl(jobId, pose), flipX: facing === 'LEFT' };
}

export function getEnemySpriteUrl(spriteId: EnemySpriteId): string {
  return `/assets/enemies/${spriteId}.svg`;
}

/** 魔王の強化・覚醒段階(1〜5)に応じた進化ビジュアルURLを返す！ */
export function getDemonLordSpriteUrl(awakening = 1): string {
  const stage = Math.max(1, Math.min(5, Math.round(awakening)));
  return `/assets/enemies/demon_lord_${stage}.svg`;
}

export function getItemSpriteUrl(spriteKey: string): string {
  return `/assets/items/${spriteKey}.svg`;
}

export function resolveHeroActionPose(
  hero: Hero,
  inCombat: boolean,
  elapsedSec: number
): ActionPose {
  if (hero.hp <= 0) return 'pinch';

  const recentAttack =
    hero.lastCombatVisual &&
    elapsedSec - hero.lastCombatVisual.at < 1.2 &&
    (hero.lastCombatVisual.actor === 'HERO' ||
      hero.lastCombatVisual.actor === 'SKILL' ||
      hero.lastCombatVisual.actor === 'HEAL');

  const recentHit =
    hero.lastCombatVisual &&
    elapsedSec - hero.lastCombatVisual.at < 0.7 &&
    hero.lastCombatVisual.actor === 'ENEMY';

  if (recentHit) return 'pinch';
  if (recentAttack) return 'attack';

  if (
    hero.isSos ||
    hero.aiState === 'TRAPPED' ||
    hero.aiState === 'FLEEING' ||
    hero.aiState === 'LOW_MENTAL_STALL' ||
    hero.hp / hero.maxHp <= 0.32 ||
    hero.mental < 32
  ) {
    return 'pinch';
  }

  if (inCombat || hero.aiState === 'COMBAT') return 'attack';
  if (hero.aiState === 'INSPECTING') return 'inspect';
  return 'idle';
}

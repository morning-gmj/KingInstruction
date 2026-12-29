import { EnemySpriteId, Hero, JobId } from './types';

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

export function getEnemySpriteUrl(spriteId: EnemySpriteId): string {
  return `/assets/enemies/${spriteId}.svg`;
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

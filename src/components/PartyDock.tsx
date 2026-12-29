import React from 'react';
import { resolveHeroActionPose } from '../game/assets';
import { FormationMode, GameState, Hero } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface PartyDockProps {
  state: GameState;
  onSelectHero: (heroId: string) => void;
  onChooseRegroupTarget: (targetHeroId: string) => void;
  onChangeFormation: (mode: FormationMode) => void;
}

export const PartyDock: React.FC<PartyDockProps> = ({
  state,
  onSelectHero,
  onChooseRegroupTarget,
  onChangeFormation,
}) => {
  const handleTap = (hero: Hero) => {
    if (state.regroupSelecting) {
      if (hero.id !== state.selectedHeroId && hero.hp > 0) {
        onChooseRegroupTarget(hero.id);
      }
      return;
    }
    onSelectHero(hero.id);
  };

  const formations: Array<{ mode: FormationMode; label: string }> = [
    { mode: 'SOLO', label: '👤単独' },
    { mode: 'DUOS', label: '👥2人組×3' },
    { mode: 'TRIOS', label: '👥3人組×2' },
  ];

  return (
    <section className="shrink-0 mx-1.5 mt-0.5 flex flex-col gap-1">
      {/* 隊列切替バー（2人組・3人組・単独をワンタップ切替！） */}
      <div className="flex items-center justify-between gap-1 px-1">
        <span className="text-[9px] font-bold text-slate-400">隊列:</span>
        <div className="flex items-center gap-1 flex-1">
          {formations.map((f) => (
            <button
              key={f.mode}
              type="button"
              onClick={() => onChangeFormation(f.mode)}
              className={`flex-1 py-0.5 rounded-full text-[9px] font-black border transition ${
                state.formationMode === f.mode
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
                  : 'bg-dungeon-900 border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6人パーティドック */}
      <div className="grid grid-cols-6 gap-1">
        {state.heroes.map((hero) => {
          const isSelected = hero.id === state.selectedHeroId;
          const isDead = hero.hp <= 0;
          const hpPct = Math.max(0, Math.round((hero.hp / hero.maxHp) * 100));
          const inCombat = !isDead && hero.aiState === 'COMBAT';
          const pose = resolveHeroActionPose(hero, inCombat, state.elapsedSec);
          const isRegroupTarget = state.regroupSelecting && !isSelected && !isDead;

          const isBuffed = !isDead && hero.encourageUntil > state.elapsedSec;
          let badge = '';
          if (isDead) badge = '💀';
          else if (hero.isSos) badge = '🆘';
          else if (hero.poisonTicks > 0) badge = '☠️';
          else if (isBuffed) badge = '🔥';
          else if (hero.aiState === 'ASSISTING') badge = '🏃';
          else if (inCombat) badge = '⚔️';
          else if (hero.aiState === 'FLEEING') badge = '💨';
          else if (hero.aiState === 'RESTING') badge = '⛺';
          else if (hero.aiState === 'INSPECTING') badge = '🔍';
          else if (hero.mental < 35) badge = '💧';

          return (
            <button
              key={hero.id}
              type="button"
              onClick={() => handleTap(hero)}
              className={`relative rounded-xl border px-1 py-1 flex flex-col items-center transition active:scale-95 ${
                isDead
                  ? 'bg-slate-950/80 border-slate-800 opacity-45'
                  : hero.isSos
                  ? 'bg-red-950/75 border-red-500 animate-sosFlash'
                  : isRegroupTarget
                  ? 'bg-amber-950/70 border-amber-400 ring-1 ring-amber-400'
                  : isBuffed
                  ? 'bg-amber-950/60 border-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                  : isSelected
                  ? 'bg-cyan-950/75 border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.35)] -translate-y-0.5'
                  : hero.omenLevel >= 1
                  ? 'bg-purple-950/60 border-purple-500/60'
                  : 'bg-dungeon-900/95 border-slate-700/80'
              }`}
            >
              {/* 班・レベルバッジ */}
              {!isDead && (
                <span className="absolute top-0.5 left-0.5 text-[6.5px] font-black px-0.5 rounded bg-black/75 text-amber-300 leading-tight tabular-nums">
                  {hero.squadId ? `${hero.squadId}·` : ''}L{hero.level}
                </span>
              )}

              <div className="relative">
                <HeroSprite jobId={hero.jobId} pose={pose} dead={isDead} className="w-8 h-8" />
                {badge && (
                  <span className="absolute -top-1 -right-1.5 text-[9px] leading-none bg-black/85 rounded-full px-0.5">
                    {badge}
                  </span>
                )}
              </div>

              <span className="text-[8px] font-black text-slate-100 truncate w-full text-center leading-tight">
                {isRegroupTarget
                  ? '合流先!'
                  : hero.equips.length > 0
                  ? `${hero.name}+${hero.equips.length}`
                  : hero.name}
              </span>

              <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden mt-0.5">
                <div
                  className={`h-full transition-all ${
                    hpPct <= 30 ? 'bg-red-500' : hpPct <= 60 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

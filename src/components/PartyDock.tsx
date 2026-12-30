import React, { useState } from 'react';
import { resolveHeroActionPose } from '../game/assets';
import { describeSeparators } from '../game/engine';
import { FormationMode, GameState, Hero, RARITY_META } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface PartyDockProps {
  state: GameState;
  onSelectHero: (heroId: string) => void;
  onChooseRegroupTarget: (targetHeroId: string) => void;
  onChangeFormation: (mode: FormationMode) => void;
  onChangeSeparators: (separators: boolean[]) => void;
  onReorderHeroes: (fromIdx: number, toIdx: number) => void;
}

const GROUP_UNDERLINE: Record<string, string> = {
  A: 'bg-cyan-400',
  B: 'bg-amber-400',
  C: 'bg-purple-400',
  SOLO: 'bg-emerald-400/70',
};

const CONNECTOR_COLOR: Record<string, string> = {
  A: 'bg-cyan-400/80 text-slate-950',
  B: 'bg-amber-400/80 text-slate-950',
  C: 'bg-purple-400/80 text-slate-950',
  SOLO: 'bg-slate-700 text-slate-300',
};

export const PartyDock: React.FC<PartyDockProps> = ({
  state,
  onSelectHero,
  onChooseRegroupTarget,
  onChangeFormation,
  onChangeSeparators,
  onReorderHeroes,
}) => {
  const [dragItem, setDragItem] = useState<{ kind: 'hero' | 'sep'; idx: number } | null>(null);
  const [dragOver, setDragOver] = useState<{ kind: 'hero' | 'sep'; idx: number } | null>(null);

  const handleTapHero = (hero: Hero) => {
    if (state.regroupSelecting) {
      if (hero.id !== state.selectedHeroId && hero.hp > 0) {
        onChooseRegroupTarget(hero.id);
      }
      return;
    }
    onSelectHero(hero.id);
  };

  const toggleSeparator = (sepIdx: number) => {
    const next = [...state.squadSeparators];
    next[sepIdx] = !next[sepIdx];
    onChangeSeparators(next);
  };

  const handleDropOnHero = (targetIdx: number) => {
    if (dragItem?.kind === 'hero' && dragItem.idx !== targetIdx) {
      onReorderHeroes(dragItem.idx, targetIdx);
    }
    setDragItem(null);
    setDragOver(null);
  };

  const handleDropOnSep = (targetSepIdx: number) => {
    if (dragItem?.kind === 'sep' && dragItem.idx !== targetSepIdx) {
      const next = [...state.squadSeparators];
      next[dragItem.idx] = false;
      next[targetSepIdx] = true;
      onChangeSeparators(next);
    }
    setDragItem(null);
    setDragOver(null);
  };

  const formations: Array<{ mode: FormationMode; label: string }> = [
    { mode: 'SOLO', label: '👤単独' },
    { mode: 'ONE_FIVE', label: '⚡1+5' },
    { mode: 'DUOS', label: '👥2×3' },
    { mode: 'TRIOS', label: '👥3×2' },
  ];

  const compText = describeSeparators(state.squadSeparators, state.heroes.length);

  return (
    <section className="shrink-0 mx-1.5 mt-0.5 flex flex-col gap-1">
      {/* プリセット切替バー（押すと下のセパレータ✕も即連動！） */}
      <div className="flex items-center justify-between gap-1 px-0.5">
        <div className="flex items-center gap-1 flex-1 min-w-0">
          {formations.map((f) => (
            <button
              key={f.mode}
              type="button"
              onClick={() => onChangeFormation(f.mode)}
              className={`flex-1 py-0.5 rounded-full text-[8.5px] font-black border transition truncate ${
                state.formationMode === f.mode
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
                  : 'bg-dungeon-900 border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span
          className="shrink-0 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700 text-[7.5px] font-black text-amber-300 max-w-[116px] truncate"
          title="間の✕タップ・ドラッグやキャラのドラッグ＆ドロップで自在に編成可能！"
        >
          {compText}
        </span>
      </div>

      {/* === 6人パーティドック ＋ 5つのインタラクティブ・セパレータ（✕／═） === */}
      <div className="flex items-stretch gap-0.5">
        {state.heroes.map((hero, idx) => {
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

          const squadKey = hero.squadId ?? 'SOLO';
          const isHeroOver = dragOver?.kind === 'hero' && dragOver.idx === idx;
          const isSepActive = idx < state.heroes.length - 1 ? state.squadSeparators[idx] : false;
          const isSepOver = dragOver?.kind === 'sep' && dragOver.idx === idx;

          return (
            <React.Fragment key={hero.id}>
              <button
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', `hero:${idx}`);
                  setDragItem({ kind: 'hero', idx });
                }}
                onDragOver={(e) => {
                  if (dragItem?.kind === 'hero') {
                    e.preventDefault();
                    setDragOver({ kind: 'hero', idx });
                  }
                }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnHero(idx);
                }}
                onDragEnd={() => {
                  setDragItem(null);
                  setDragOver(null);
                }}
                onClick={() => handleTapHero(hero)}
                className={`relative flex-1 min-w-0 rounded-xl border px-0.5 pt-1 pb-1.5 flex flex-col items-center transition active:scale-95 overflow-hidden ${
                  isHeroOver
                    ? 'bg-amber-900/70 border-amber-300 ring-2 ring-amber-300 scale-105'
                    : isDead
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
                title={`${hero.name}（タップでカメラ追跡／ドラッグ＆ドロップで班を移動）`}
              >
                {!isDead && (
                  <span
                    className={`absolute top-0.5 left-0.5 text-[5.5px] font-black px-0.5 rounded leading-tight ${RARITY_META[hero.rarity].badgeClass}`}
                  >
                    {hero.rarity}
                  </span>
                )}

                <div className="relative pointer-events-none">
                  <HeroSprite
                    jobId={hero.jobId}
                    pose={pose}
                    facing={hero.facing}
                    dead={isDead}
                    className="w-7 h-7"
                  />
                  {badge && (
                    <span className="absolute -top-1 -right-1.5 text-[8.5px] leading-none bg-black/85 rounded-full px-0.5">
                      {badge}
                    </span>
                  )}
                </div>

                <span className="text-[7.5px] font-black text-slate-100 truncate w-full text-center leading-tight pointer-events-none">
                  {isRegroupTarget
                    ? '合流先!'
                    : hero.squadId
                    ? `${hero.squadId}·${hero.name}`
                    : hero.name}
                </span>

                <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden mt-0.5 pointer-events-none">
                  <div
                    className={`h-full transition-all ${
                      hpPct <= 30 ? 'bg-red-500' : hpPct <= 60 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>

                {/* 下端の所属班カラーバー（同じ班の連結が一目でわかる！） */}
                <span
                  className={`absolute bottom-0 inset-x-0 h-[3px] ${GROUP_UNDERLINE[squadKey]}`}
                />
              </button>

              {/* キャラ間のスリム・セパレータ（1タップで✕追加/削除、ドラッグで位置移動！） */}
              {idx < state.heroes.length - 1 && (
                <button
                  type="button"
                  draggable={isSepActive}
                  onDragStart={(e) => {
                    if (!isSepActive) return;
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', `sep:${idx}`);
                    setDragItem({ kind: 'sep', idx });
                  }}
                  onDragOver={(e) => {
                    if (dragItem?.kind === 'sep') {
                      e.preventDefault();
                      setDragOver({ kind: 'sep', idx });
                    }
                  }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnSep(idx);
                  }}
                  onDragEnd={() => {
                    setDragItem(null);
                    setDragOver(null);
                  }}
                  onClick={() => toggleSeparator(idx)}
                  className={`shrink-0 w-3.5 rounded-md flex items-center justify-center text-[9px] font-black transition active:scale-90 ${
                    isSepOver
                      ? 'bg-amber-400 text-slate-950 ring-2 ring-yellow-200 scale-110'
                      : isSepActive
                      ? 'bg-rose-500/80 border border-rose-200/90 text-white cursor-grab hover:bg-rose-500'
                      : `${CONNECTOR_COLOR[squadKey]} opacity-65 hover:opacity-100`
                  }`}
                  title={
                    isSepActive
                      ? 'タップで区切り✕を外して連結／ドラッグで移動'
                      : 'タップで区切り✕を入れて別パーティーに分割'
                  }
                >
                  {isSepActive ? '✕' : '·'}
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </section>
  );
};

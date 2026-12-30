import React from 'react';
import { GameState, HeroCommand } from '../game/types';

interface CommandBarProps {
  state: GameState;
  onBasicCommand: (cmd: HeroCommand) => void;
  onToggleRegroupSelect: () => void;
  onRally: () => void;
  onCancelRally: () => void;
  onRescue: () => void;
  onEncourage: () => void;
}

interface TrumpButtonProps {
  emoji: string;
  label: string;
  subLabel?: string;
  cooldown: number;
  maxCooldown: number;
  disabled?: boolean;
  accent: 'gold' | 'red' | 'cyan';
  onClick: () => void;
}

const TrumpButton: React.FC<TrumpButtonProps> = ({
  emoji,
  label,
  subLabel,
  cooldown,
  maxCooldown,
  disabled,
  accent,
  onClick,
}) => {
  const onCd = cooldown > 0.05;
  const ratio = onCd ? Math.min(1, cooldown / maxCooldown) : 0;
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ratio);

  const isDisabled = disabled || onCd;
  const activeColors =
    accent === 'gold'
      ? 'bg-gradient-to-b from-amber-500/30 to-amber-700/20 border-amber-400/80 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.3)] hover:from-amber-500/40'
      : accent === 'red'
      ? 'bg-gradient-to-b from-rose-500/30 to-red-700/20 border-rose-400/80 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.3)] hover:from-rose-500/40'
      : 'bg-gradient-to-b from-cyan-500/30 to-sky-700/20 border-cyan-400/80 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.28)] hover:from-cyan-500/40';

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className={`relative flex-1 h-full rounded-xl border px-1.5 flex items-center justify-center gap-1.5 transition active:scale-95 ${
        isDisabled
          ? 'bg-dungeon-900/90 border-slate-800 text-slate-500 cursor-not-allowed'
          : activeColors
      }`}
    >
      <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
        <svg className="w-7 h-7 -rotate-90" viewBox="0 0 32 32">
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.2)"
            strokeWidth="2.5"
          />
          {onCd && (
            <circle
              cx="16"
              cy="16"
              r={radius}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          )}
        </svg>
        <span className="absolute text-xs font-black">
          {onCd ? Math.ceil(cooldown) : emoji}
        </span>
      </div>

      <div className="flex flex-col items-start leading-tight min-w-0">
        <span className="text-[11px] font-black truncate">{label}</span>
        {subLabel && <span className="text-[9px] opacity-85 truncate">{subLabel}</span>}
      </div>
    </button>
  );
};

export const CommandBar: React.FC<CommandBarProps> = ({
  state,
  onBasicCommand,
  onToggleRegroupSelect,
  onRally,
  onCancelRally,
  onRescue,
  onEncourage,
}) => {
  const hero = state.heroes.find((h) => h.id === state.selectedHeroId);
  const heroDead = !hero || hero.hp <= 0;

  return (
    <section className="h-[11.5%] min-h-[76px] max-h-[88px] shrink-0 mx-1.5 my-1 flex flex-col gap-1">
      {/* 上段：普段の指示（探索 / 精査 / 休憩 / 合流） */}
      <div className="flex-1 flex items-center gap-1">
        <button
          type="button"
          disabled={heroDead}
          onClick={() => onBasicCommand('EXPLORE')}
          className={`flex-1 h-full rounded-xl border text-[10.5px] font-black flex items-center justify-center gap-0.5 transition active:scale-95 ${
            heroDead
              ? 'bg-dungeon-900 border-slate-800 text-slate-600'
              : hero.command === 'EXPLORE' && !state.regroupSelecting
              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
              : 'bg-dungeon-850 border-slate-700 text-slate-300 hover:border-cyan-500/60'
          }`}
        >
          <span>🚩</span>
          <span>探索</span>
        </button>

        <button
          type="button"
          disabled={heroDead}
          onClick={() => onBasicCommand('INSPECT')}
          className={`flex-1 h-full rounded-xl border text-[10.5px] font-black flex items-center justify-center gap-0.5 transition active:scale-95 ${
            heroDead
              ? 'bg-dungeon-900 border-slate-800 text-slate-600'
              : hero.command === 'INSPECT' && !state.regroupSelecting
              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
              : 'bg-dungeon-850 border-slate-700 text-slate-300 hover:border-cyan-500/60'
          }`}
        >
          <span>🔍</span>
          <span>精査</span>
        </button>

        <button
          type="button"
          disabled={heroDead}
          onClick={() => onBasicCommand('REST')}
          className={`flex-1 h-full rounded-xl border text-[10.5px] font-black flex items-center justify-center gap-0.5 transition active:scale-95 ${
            heroDead
              ? 'bg-dungeon-900 border-slate-800 text-slate-600'
              : hero.command === 'REST' || hero.aiState === 'RESTING'
              ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
              : 'bg-dungeon-850 border-slate-700 text-slate-300 hover:border-emerald-400/60'
          }`}
        >
          <span>⛺</span>
          <span>休憩</span>
        </button>

        <button
          type="button"
          disabled={heroDead}
          onClick={onToggleRegroupSelect}
          className={`flex-1 h-full rounded-xl border text-[10.5px] font-black flex items-center justify-center gap-0.5 transition active:scale-95 ${
            heroDead
              ? 'bg-dungeon-900 border-slate-800 text-slate-600'
              : state.regroupSelecting
              ? 'bg-amber-500/35 border-amber-300 text-amber-100 animate-pulse'
              : hero.command === 'REGROUP'
              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
              : 'bg-dungeon-850 border-slate-700 text-slate-300 hover:border-amber-400/60'
          }`}
        >
          <span>🤝</span>
          <span>{state.regroupSelecting ? '選択中' : '合流'}</span>
        </button>
      </div>

      {/* 下段：王様の切り札 3種（全員集合中はワンタップでキャンセル可能！） */}
      <div className="flex-1 flex items-center gap-1.5">
        {state.rallyActive ? (
          <button
            type="button"
            onClick={onCancelRally}
            className="flex-1 h-full rounded-xl border-2 border-rose-400 bg-rose-600/35 text-rose-100 font-black text-[11px] flex items-center justify-center gap-1 shadow-[0_0_12px_rgba(244,63,94,0.45)] active:scale-95 transition animate-pulse"
          >
            <span>✖</span>
            <span>集合解除</span>
          </button>
        ) : state.rallySelecting ? (
          <button
            type="button"
            onClick={onRally}
            className="flex-1 h-full rounded-xl border-2 border-amber-300 bg-amber-500/35 text-amber-100 font-black text-[10px] flex flex-col items-center justify-center leading-tight shadow-[0_0_12px_rgba(250,204,21,0.5)] active:scale-95 transition animate-pulse"
          >
            <span>📣 ここへ集合</span>
            <span className="text-[8px] opacity-90">地図タップも可</span>
          </button>
        ) : (
          <TrumpButton
            emoji="📣"
            label="招集"
            subLabel="任意地点へ"
            cooldown={state.skills.rallyCooldown}
            maxCooldown={state.skills.rallyMaxCooldown}
            accent="cyan"
            onClick={onRally}
          />
        )}

        <TrumpButton
          emoji="✨"
          label="救う"
          subLabel={`残${state.skills.rescueCharges}/${state.skills.rescueMaxCharges}`}
          cooldown={state.skills.rescueCooldown}
          maxCooldown={state.skills.rescueMaxCooldown}
          disabled={state.skills.rescueCharges <= 0}
          accent="red"
          onClick={onRescue}
        />

        <TrumpButton
          emoji="🔥"
          label="鼓舞"
          subLabel="全ステ強化"
          cooldown={state.skills.encourageCooldown}
          maxCooldown={state.skills.encourageMaxCooldown}
          accent="gold"
          onClick={onEncourage}
        />
      </div>
    </section>
  );
};

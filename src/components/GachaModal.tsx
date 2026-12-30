import React, { useEffect, useState } from 'react';
import { JOB_DEFINITIONS } from '../game/jobs';
import { PartyMemberDraft, RARITY_META } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface GachaModalProps {
  dungeonLevel: number;
  draft: PartyMemberDraft[];
  gachaTickets: number;
  onPullAgain: () => void;
  onConfirm: () => void;
}

export const GachaModal: React.FC<GachaModalProps> = ({
  dungeonLevel,
  draft,
  gachaTickets,
  onPullAgain,
  onConfirm,
}) => {
  const [revealedCount, setRevealedCount] = useState(0);

  useEffect(() => {
    setRevealedCount(0);
    const timers: number[] = [];
    for (let i = 1; i <= draft.length; i++) {
      timers.push(window.setTimeout(() => setRevealedCount(i), i * 190));
    }
    return () => timers.forEach(clearTimeout);
  }, [draft]);

  const hasSSR = draft.some((d) => d.rarity === 'SSR');
  const hasC = draft.some((d) => d.rarity === 'C');
  const allRevealed = revealedCount >= draft.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-[400px] max-h-[88vh] rounded-2xl bg-gradient-to-b from-indigo-950/95 via-dungeon-950 to-slate-950 border-2 border-amber-400/75 shadow-[0_0_44px_rgba(245,158,11,0.4)] flex flex-col overflow-hidden">
        {/* ヘッダー */}
        <div className="px-4 py-3 text-center bg-gradient-to-r from-amber-500/20 via-fuchsia-500/20 to-cyan-500/20 border-b border-amber-400/40">
          <div className="text-[10px] font-black tracking-widest text-amber-300">
            🎰 ROYAL HERO SUMMON — 魔王城 Lv.{dungeonLevel}
          </div>
          <h2 className="text-lg font-black text-white mt-0.5">
            {hasSSR && allRevealed
              ? '🌈 奇跡の超有能【SSR】降臨!!'
              : hasC && allRevealed
              ? '⚡ 勇者6名召喚完了！（ポンコツ混入注意！）'
              : '✨ 王家の勇者6連召喚ガチャ！'}
          </h2>
          <p className="text-[9.5px] text-slate-300 mt-0.5">
            超有能な神童(SSR)から戦力外ポンコツ(C)まで才能格差あり！
          </p>
        </div>

        {/* 6連ガチャ結果グリッド */}
        <div
          className="flex-1 overflow-y-auto thin-scroll p-3 grid grid-cols-2 gap-2"
          onClick={() => setRevealedCount(draft.length)}
        >
          {draft.map((m, idx) => {
            const revealed = idx < revealedCount;
            const def = JOB_DEFINITIONS[m.jobId];
            const rMeta = RARITY_META[m.rarity];
            const effAtk = Math.round(def.atk * rMeta.statMult);
            const effHp = Math.round(def.maxHp * rMeta.statMult);

            if (!revealed) {
              return (
                <div
                  key={m.id}
                  className="h-[116px] rounded-xl border-2 border-cyan-400/50 bg-slate-900/90 flex flex-col items-center justify-center animate-pulse"
                >
                  <span className="text-2xl">✨</span>
                  <span className="text-[10px] font-black text-cyan-300 mt-1">召喚中...</span>
                </div>
              );
            }

            return (
              <div
                key={m.id}
                className={`p-2 rounded-xl border-2 bg-dungeon-900/95 flex flex-col justify-between transition-all ${rMeta.borderClass}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black leading-none ${rMeta.badgeClass}`}
                  >
                    {rMeta.shortLabel} {rMeta.stars}
                  </span>
                  <span className="text-[9px] font-bold text-slate-300">
                    {def.emoji} {def.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 my-1">
                  <div
                    className="w-11 h-11 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0"
                    style={{ borderColor: def.accentColor }}
                  >
                    <HeroSprite jobId={m.jobId} pose={m.rarity === 'C' ? 'pinch' : m.rarity === 'SSR' ? 'attack' : 'idle'} className="w-10 h-10" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-white truncate">{m.name}</div>
                    <div
                      className={`text-[9px] font-black truncate ${
                        m.rarity === 'SSR'
                          ? 'text-amber-300'
                          : m.rarity === 'C'
                          ? 'text-rose-400'
                          : 'text-cyan-200'
                      }`}
                    >
                      【{m.talentTitle}】
                    </div>
                    <div className="text-[8.5px] text-slate-300 tabular-nums mt-0.5">
                      HP:{effHp} ATK:{effAtk}
                    </div>
                  </div>
                </div>

                <div className="text-[8px] text-slate-400 line-clamp-2 leading-tight">
                  {m.talentSummary}
                </div>
              </div>
            );
          })}
        </div>

        {/* フッターボタン */}
        <div className="p-3 bg-slate-950/90 border-t border-slate-800 flex gap-2">
          <button
            type="button"
            disabled={gachaTickets <= 0}
            onClick={onPullAgain}
            className="flex-1 py-2.5 rounded-xl bg-fuchsia-600/25 border border-fuchsia-400 text-fuchsia-100 font-black text-xs hover:bg-fuchsia-600/35 disabled:opacity-35 active:scale-95 transition"
          >
            🎟️ 引き直す (残{gachaTickets})
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-[1.3] py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 text-slate-950 font-black text-xs shadow-[0_0_20px_rgba(245,158,11,0.45)] hover:brightness-110 active:scale-95 transition"
          >
            👑 この6名で確定！
          </button>
        </div>
      </div>
    </div>
  );
};

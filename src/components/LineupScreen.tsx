import React, { useState } from 'react';
import { BG_ASSETS } from '../game/assets';
import { JOB_DEFINITIONS } from '../game/jobs';
import { FormationMode, PartyMemberDraft } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface LineupScreenProps {
  dungeonLevel: number;
  partyDraft: PartyMemberDraft[];
  formationMode: FormationMode;
  onSwapOrder: (idxA: number, idxB: number) => void;
  onChangeFormation: (mode: FormationMode) => void;
  onShuffleOrder: () => void;
  onRerollNames: () => void;
  onBackToLobby: () => void;
  onConfirmSortie: () => void;
}

function getSlotRoleLabel(idx: number, mode: FormationMode): { squad: string; role: string; color: string } {
  if (mode === 'SOLO') {
    if (idx === 0) return { squad: '先鋒', role: '先頭ボーナス(+速度/士気)', color: 'bg-amber-500/25 border-amber-400 text-amber-200' };
    if (idx <= 2) return { squad: '前衛', role: '敵の標的になりやすい', color: 'bg-orange-500/20 border-orange-400/70 text-orange-200' };
    return { squad: '後衛', role: '後方支援・安全寄り', color: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200' };
  }
  if (mode === 'DUOS') {
    const squads = ['A班', 'B班', 'C班'];
    const squad = squads[Math.floor(idx / 2)] ?? 'A班';
    const isLeader = idx % 2 === 0;
    return {
      squad,
      role: idx === 0 ? '先鋒・班長(速度+5%)' : isLeader ? '班長(先導)' : '同行(後方支援)',
      color: isLeader
        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
        : 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
    };
  }
  const squad = idx < 3 ? 'A班' : 'B班';
  const isLeader = idx === 0 || idx === 3;
  return {
    squad,
    role: idx === 0 ? '先鋒・班長(速度+5%)' : isLeader ? '班長(先導)' : '同行メンバー',
    color: isLeader
      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
      : 'bg-purple-500/20 border-purple-400/60 text-purple-200',
  };
}

export const LineupScreen: React.FC<LineupScreenProps> = ({
  dungeonLevel,
  partyDraft,
  formationMode,
  onSwapOrder,
  onChangeFormation,
  onShuffleOrder,
  onRerollNames,
  onBackToLobby,
  onConfirmSortie,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const handleTapSlot = (idx: number) => {
    if (selectedIdx === null) {
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }
    onSwapOrder(selectedIdx, idx);
    setSelectedIdx(null);
  };

  const formations: Array<{ mode: FormationMode; label: string }> = [
    { mode: 'DUOS', label: '👥 2人組×3班' },
    { mode: 'TRIOS', label: '👥 3人組×2班' },
    { mode: 'SOLO', label: '👤 単独散開' },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between p-3.5 overflow-y-auto thin-scroll relative">
      {/* ヘッダー */}
      <div>
        <div
          className="relative rounded-2xl overflow-hidden border border-cyan-400/50 p-2.5 text-center bg-cover bg-center"
          style={{ backgroundImage: `url(${BG_ASSETS.corridor})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/85 to-dungeon-950/95" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/70 text-[10px] font-black text-amber-200 mb-1">
              <span>⚔️ 魔王城 Lv.{dungeonLevel} 出撃前作戦会議</span>
            </div>
            <h2 className="text-base font-black text-white">
              勇者一行の「並び順」を決めよ！
            </h2>
            <p className="text-[9.5px] text-cyan-200 mt-0.5 leading-snug">
              2人をタップして入れ替え（または▲▼で移動）。
              <br />
              前の順番ほど<strong className="text-amber-300">班長・前衛（盾役）</strong>、後ろほど<strong className="text-cyan-300">後衛（安全寄り）</strong>になります！
            </p>
          </div>
        </div>

        {/* 隊列モード切替＆便利ボタン */}
        <div className="mt-2.5 flex flex-col gap-1.5">
          <div className="grid grid-cols-3 gap-1">
            {formations.map((f) => (
              <button
                key={f.mode}
                type="button"
                onClick={() => onChangeFormation(f.mode)}
                className={`py-1.5 rounded-xl text-[10px] font-black border transition ${
                  formationMode === f.mode
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.3)]'
                    : 'bg-dungeon-900 border-slate-700 text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[9.5px] text-slate-400">
              {selectedIdx !== null
                ? `✨ ${selectedIdx + 1}番目「${partyDraft[selectedIdx]?.name}」と入れ替える相手をタップ！`
                : '💡 タップで2名の順番をスワップできます'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedIdx(null);
                  onRerollNames();
                }}
                className="px-2 py-0.5 rounded-lg bg-dungeon-850 border border-slate-600 text-[9px] font-bold text-slate-200 hover:border-amber-400"
              >
                🎲 名前変更
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedIdx(null);
                  onShuffleOrder();
                }}
                className="px-2 py-0.5 rounded-lg bg-dungeon-850 border border-slate-600 text-[9px] font-bold text-cyan-200 hover:border-cyan-400"
              >
                🔀 並びシャッフル
              </button>
            </div>
          </div>
        </div>

        {/* 6名の並び順カードリスト */}
        <div className="mt-2 flex flex-col gap-1.5">
          {partyDraft.map((member, idx) => {
            const def = JOB_DEFINITIONS[member.jobId];
            const slotMeta = getSlotRoleLabel(idx, formationMode);
            const isSelected = selectedIdx === idx;
            return (
              <div
                key={member.id}
                onClick={() => handleTapSlot(idx)}
                className={`p-1.5 rounded-xl border flex items-center gap-2 cursor-pointer transition active:scale-[0.99] ${
                  isSelected
                    ? 'bg-amber-950/60 border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_16px_rgba(245,158,11,0.35)]'
                    : 'bg-dungeon-900/95 border-slate-700/90 hover:border-cyan-400/70'
                }`}
              >
                {/* 順番バッジ */}
                <div className="flex flex-col items-center justify-center w-8 shrink-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : idx <= 2
                        ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/60'
                        : 'bg-slate-800 text-slate-300 border border-slate-600'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-[7.5px] font-black text-slate-400 mt-0.5">
                    {slotMeta.squad}
                  </span>
                </div>

                {/* キャラ画像 */}
                <div
                  className="w-11 h-11 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0"
                  style={{ borderColor: def.accentColor }}
                >
                  <HeroSprite jobId={member.jobId} pose="idle" alt={member.name} className="w-10 h-10" />
                </div>

                {/* 名前・職業・役割・ステータス */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white truncate">
                      {member.name}
                    </span>
                    <span className="text-[9.5px] font-bold text-slate-300 shrink-0">
                      {def.emoji} {def.name}
                    </span>
                    <span
                      className={`ml-auto px-1.5 py-0.5 rounded-full border text-[7.5px] font-black shrink-0 ${slotMeta.color}`}
                    >
                      {slotMeta.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[8.5px] text-slate-300 mt-0.5 tabular-nums">
                    <span>HP:{def.maxHp}</span>
                    <span>ATK:{def.atk}</span>
                    <span>DEF:{def.def}</span>
                    <span>SPD:{def.speed.toFixed(1)}</span>
                  </div>
                  <div className="text-[8px] text-slate-400 truncate mt-0.5">
                    {def.skillSummary}
                  </div>
                </div>

                {/* 上下移動ボタン */}
                <div
                  className="flex flex-col gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      setSelectedIdx(null);
                      onSwapOrder(idx, idx - 1);
                    }}
                    className="w-6 h-5 rounded bg-dungeon-850 border border-slate-600 text-[9px] text-slate-200 disabled:opacity-25 hover:border-cyan-400"
                    title="1つ前へ"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    disabled={idx === partyDraft.length - 1}
                    onClick={() => {
                      setSelectedIdx(null);
                      onSwapOrder(idx, idx + 1);
                    }}
                    className="w-6 h-5 rounded bg-dungeon-850 border border-slate-600 text-[9px] text-slate-200 disabled:opacity-25 hover:border-cyan-400"
                    title="1つ後ろへ"
                  >
                    ▼
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 下部アクションボタン */}
      <div className="mt-3 pt-2 border-t border-slate-800 flex gap-2">
        <button
          type="button"
          onClick={onBackToLobby}
          className="px-3 py-3 rounded-xl bg-dungeon-850 border border-slate-600 text-slate-300 font-bold text-xs hover:bg-slate-800 active:scale-95 transition"
        >
          ← 戻る
        </button>
        <button
          type="button"
          onClick={onConfirmSortie}
          className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 text-slate-950 font-black text-sm tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-[0.98] transition"
        >
          🚪 この並び順で魔王城へ突入！
        </button>
      </div>
    </div>
  );
};

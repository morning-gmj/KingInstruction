import React, { useState } from 'react';
import { BG_ASSETS } from '../game/assets';
import { describeSeparators, separatorsToSquadIds } from '../game/engine';
import { JOB_DEFINITIONS } from '../game/jobs';
import {
  FormationMode,
  MAP_PATTERN_LABELS,
  MapPattern,
  MAX_DUNGEON_LEVEL,
  PartyMemberDraft,
  RARITY_META,
  SquadId,
} from '../game/types';
import { HeroSprite } from './HeroSprite';

interface LineupScreenProps {
  mapPattern: MapPattern;
  dungeonLevel: number;
  partyDraft: Array<PartyMemberDraft | null>;
  formationMode: FormationMode;
  squadSeparators: boolean[];
  carryOverNotice: { carriedCount: number; recruitedCount: number } | null;
  dismissRemaining: number;
  onReorderDraft: (fromIdx: number, toIdx: number) => void;
  onChangeFormation: (mode: FormationMode) => void;
  onChangeSeparators: (seps: boolean[]) => void;
  onDismissMember: (slotIndex: number) => void;
  onHireRandomMember: (slotIndex: number) => void;
  onHireAllVacant: () => void;
  onShuffleOrder: () => void;
  onRerollNames: () => void;
  onBackToLobby: () => void;
  onConfirmSortie: () => void;
}

const GROUP_BORDER: Record<string, string> = {
  SOLO: 'border-emerald-400/80 bg-emerald-950/35',
  A: 'border-cyan-400/85 bg-cyan-950/45',
  B: 'border-amber-400/85 bg-amber-950/45',
  C: 'border-purple-400/85 bg-purple-950/45',
};

const GROUP_CONNECTOR: Record<string, string> = {
  A: 'bg-cyan-400/80 text-slate-950',
  B: 'bg-amber-400/80 text-slate-950',
  C: 'bg-purple-400/80 text-slate-950',
  SOLO: 'bg-slate-600 text-slate-200',
};

function getSlotRoleLabel(
  idx: number,
  squadIds: SquadId[]
): { role: string; color: string } {
  const sq = squadIds[idx] ?? null;
  if (!sq) {
    return {
      role: idx === 0 ? '先鋒・高速単独(+28%)' : '高速単独(+28%/視+1)',
      color: 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200',
    };
  }
  const members = squadIds
    .map((s, i) => (s === sq ? i : -1))
    .filter((i) => i >= 0);
  const isLeader = members[0] === idx;
  return {
    role: isLeader ? `${sq}班リーダー(${members.length}人)` : `${sq}班同行(${members.length}人)`,
    color: isLeader
      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
      : 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
  };
}

export const LineupScreen: React.FC<LineupScreenProps> = ({
  mapPattern,
  dungeonLevel,
  partyDraft,
  formationMode,
  squadSeparators,
  carryOverNotice,
  dismissRemaining,
  onReorderDraft,
  onChangeFormation,
  onChangeSeparators,
  onDismissMember,
  onHireRandomMember,
  onHireAllVacant,
  onShuffleOrder,
  onRerollNames,
  onBackToLobby,
  onConfirmSortie,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [dragPayload, setDragPayload] = useState<{ kind: 'hero' | 'sep'; idx: number } | null>(null);
  const [dragOver, setDragOver] = useState<{ kind: 'hero' | 'sep'; idx: number } | null>(null);

  const squadIds = separatorsToSquadIds(squadSeparators, partyDraft.length);
  const compSummary = describeSeparators(squadSeparators, partyDraft.length);
  const vacantCount = partyDraft.filter((m) => m === null).length;
  const modeLabel = MAP_PATTERN_LABELS[mapPattern];

  const toggleSeparator = (sepIdx: number) => {
    const next = [...squadSeparators];
    next[sepIdx] = !next[sepIdx];
    onChangeSeparators(next);
  };

  const handleDropOnHero = (targetIdx: number) => {
    if (dragPayload?.kind === 'hero' && dragPayload.idx !== targetIdx) {
      onReorderDraft(dragPayload.idx, targetIdx);
    }
    setDragPayload(null);
    setDragOver(null);
  };

  const handleDropOnSep = (targetSepIdx: number) => {
    if (dragPayload?.kind === 'sep' && dragPayload.idx !== targetSepIdx) {
      const next = [...squadSeparators];
      next[dragPayload.idx] = false;
      next[targetSepIdx] = true;
      onChangeSeparators(next);
    }
    setDragPayload(null);
    setDragOver(null);
  };

  const handleTapSlot = (idx: number) => {
    if (selectedIdx === null) {
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }
    onReorderDraft(selectedIdx, idx);
    setSelectedIdx(null);
  };

  const formations: Array<{ mode: FormationMode; label: string }> = [
    { mode: 'SOLO', label: '👤 全員単独' },
    { mode: 'ONE_FIVE', label: '⚡ 1人+5人' },
    { mode: 'DUOS', label: '👥 2+2+2' },
    { mode: 'TRIOS', label: '👥 3+3' },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between p-3 overflow-y-auto thin-scroll relative">
      <div>
        {/* ヘッダー */}
        <div
          className="relative rounded-2xl overflow-hidden border border-cyan-400/50 p-2 text-center bg-cover bg-center"
          style={{ backgroundImage: `url(${BG_ASSETS.corridor})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/85 to-dungeon-950/95" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/70 text-[10px] font-black text-amber-200 mb-0.5">
              <span>
                ⚔️ {modeLabel} 魔王城 Lv.{dungeonLevel}/{MAX_DUNGEON_LEVEL} 出撃前作戦会議
              </span>
            </div>
            <h2 className="text-sm font-black text-white">
              キャラ＆仕切り「✕」でパーティー編成！
            </h2>
            <p className="text-[9px] text-cyan-200 mt-0.5 leading-snug">
              間の<strong className="text-rose-300">「✕ / ═」をタップ・ドラッグ</strong>で区切り切替！
              {carryOverNotice ? (
                <> 階層アップ特典で<strong className="text-amber-300">1名まで解雇→ランダム雇用</strong>できます！</>
              ) : (
                <> キャラのドラッグ＆ドロップで並び替え可能！</>
              )}
            </p>
          </div>
        </div>

        {/* 生存者引き継ぎ＆1回限定解雇バナー */}
        {carryOverNotice && (
          <div className="mt-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-950/75 border border-cyan-400/70 text-[9.5px] text-cyan-100 font-bold leading-snug flex items-center justify-between gap-2">
            <div>
              ✨ 生存者 <strong className="text-amber-300">{carryOverNotice.carriedCount}名</strong> 引き継ぎ
              {carryOverNotice.recruitedCount > 0 && (
                <>（欠員{carryOverNotice.recruitedCount}名補充）</>
              )}
              <span className="text-slate-300 block text-[8px]">
                ※勇者Lv・所持アイテムはリセットされます
              </span>
            </div>
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full text-[8.5px] font-black border ${
                dismissRemaining > 0
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                  : 'bg-slate-900 border-slate-600 text-slate-400'
              }`}
            >
              ✂️ 解雇枠: {dismissRemaining > 0 ? `残${dismissRemaining}回` : '使用済(0/1)'}
            </span>
          </div>
        )}

        {/* プリセットボタン（押すとセパレータ✕も自動連動！） */}
        <div className="mt-2 flex flex-col gap-1.5">
          <div className="grid grid-cols-4 gap-1">
            {formations.map((f) => (
              <button
                key={f.mode}
                type="button"
                onClick={() => onChangeFormation(f.mode)}
                className={`py-1.5 rounded-xl text-[9.5px] font-black border transition ${
                  formationMode === f.mode
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.3)]'
                    : 'bg-dungeon-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* === 直感ビジュアル・セパレータ編成バー（例: 1 2 3 ✕ 4 5 ✕ 6） === */}
          <div className="p-2 rounded-2xl bg-slate-950/90 border border-cyan-500/40 shadow-inner">
            <div className="flex items-center justify-between gap-1 mb-1.5">
              <span className="text-[9.5px] font-black text-amber-300 truncate">
                📋 編成: {compSummary}
              </span>
              <span className="text-[8px] text-slate-400 shrink-0">
                ✕=区切る / ═=同じ班
              </span>
            </div>

            <div className="flex items-center justify-between gap-0.5">
              {partyDraft.map((member, idx) => {
                const sq = squadIds[idx] ?? null;
                const sqKey = sq ?? 'SOLO';
                const isHeroOver = dragOver?.kind === 'hero' && dragOver.idx === idx;
                const isSepActive = idx < partyDraft.length - 1 ? squadSeparators[idx] : false;
                const isSepOver = dragOver?.kind === 'sep' && dragOver.idx === idx;

                return (
                  <React.Fragment key={member ? member.id : `slot_${idx}`}>
                    <div
                      draggable={Boolean(member)}
                      onDragStart={(e) => {
                        if (!member) return;
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', `hero:${idx}`);
                        setDragPayload({ kind: 'hero', idx });
                      }}
                      onDragOver={(e) => {
                        if (dragPayload?.kind === 'hero') {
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
                        setDragPayload(null);
                        setDragOver(null);
                      }}
                      onClick={() => (member ? handleTapSlot(idx) : onHireRandomMember(idx))}
                      className={`relative flex-1 min-w-0 rounded-xl border-2 px-0.5 py-1 flex flex-col items-center cursor-grab active:cursor-grabbing select-none transition ${
                        member ? GROUP_BORDER[sqKey] : 'border-dashed border-emerald-400/75 bg-slate-900/70'
                      } ${
                        isHeroOver
                          ? 'ring-2 ring-amber-300 scale-105'
                          : selectedIdx === idx
                          ? 'ring-2 ring-amber-400'
                          : ''
                      }`}
                    >
                      <span className="text-[7px] font-black text-slate-300 leading-none">
                        {idx + 1}
                      </span>
                      {member ? (
                        <>
                          <HeroSprite
                            jobId={member.jobId}
                            pose={member.rarity === 'C' ? 'pinch' : 'idle'}
                            className="w-7 h-7 pointer-events-none"
                          />
                          <span className="text-[7px] font-black text-white truncate w-full text-center leading-tight">
                            {member.name}
                          </span>
                          <span className="text-[6.5px] font-bold text-slate-300 leading-none">
                            {sq ? `${sq}班` : '単独'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="h-7 flex items-center text-sm">🎲</span>
                          <span className="text-[7px] font-black text-emerald-300 leading-tight">
                            雇用
                          </span>
                          <span className="text-[6.5px] text-slate-400 leading-none">空き</span>
                        </>
                      )}
                    </div>

                    {idx < partyDraft.length - 1 && (
                      <button
                        type="button"
                        draggable={isSepActive}
                        onDragStart={(e) => {
                          if (!isSepActive) return;
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `sep:${idx}`);
                          setDragPayload({ kind: 'sep', idx });
                        }}
                        onDragOver={(e) => {
                          if (dragPayload?.kind === 'sep') {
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
                          setDragPayload(null);
                          setDragOver(null);
                        }}
                        onClick={() => toggleSeparator(idx)}
                        className={`shrink-0 w-4 h-12 rounded-md flex items-center justify-center font-black text-[10px] transition active:scale-90 ${
                          isSepOver
                            ? 'bg-amber-400 text-slate-950 ring-2 ring-yellow-200 scale-110'
                            : isSepActive
                            ? 'bg-rose-500/85 border border-rose-200 text-white shadow-[0_0_8px_rgba(244,63,94,0.6)] cursor-grab'
                            : `${GROUP_CONNECTOR[sqKey]} opacity-80 hover:opacity-100`
                        }`}
                      >
                        {isSepActive ? '✕' : '═'}
                      </button>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* 補助ボタン */}
          <div className="flex items-center justify-between gap-1 px-0.5 flex-wrap">
            <span className="text-[8.5px] text-slate-400 truncate">
              {selectedIdx !== null && partyDraft[selectedIdx]
                ? `✨ ${selectedIdx + 1}番目「${partyDraft[selectedIdx]?.name}」の移動先をタップ！`
                : dismissRemaining > 0
                ? '💡 1名だけ「解雇」→ランダム雇用可能／ドラッグ移動OK'
                : '💡 ドラッグ移動・▲▼・✕タップで自在に編成OK'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedIdx(null);
                  onRerollNames();
                }}
                className="px-1.5 py-0.5 rounded-lg bg-dungeon-850 border border-slate-600 text-[8.5px] font-bold text-slate-200 hover:border-amber-400"
              >
                🎲 名前
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedIdx(null);
                  onShuffleOrder();
                }}
                className="px-1.5 py-0.5 rounded-lg bg-dungeon-850 border border-slate-600 text-[8.5px] font-bold text-cyan-200 hover:border-cyan-400"
              >
                🔀 順番
              </button>
            </div>
          </div>
        </div>

        {/* 6名の詳細カードリスト（解雇＆ランダム雇用対応！） */}
        <div className="mt-1.5 flex flex-col gap-1">
          {partyDraft.map((member, idx) => {
            const hasSepAfter = idx < partyDraft.length - 1 && squadSeparators[idx];

            if (!member) {
              return (
                <React.Fragment key={`vacant_row_${idx}`}>
                  <div className="p-2 rounded-xl border-2 border-dashed border-emerald-400/75 bg-slate-950/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-[11px] font-black text-emerald-300">
                          空き枠（解雇済み）
                        </div>
                        <div className="text-[8.5px] text-slate-400">
                          新しい勇者をランダムで雇用してください
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onHireRandomMember(idx)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black hover:brightness-110 active:scale-95 transition"
                    >
                      🎲 ランダム雇用
                    </button>
                  </div>
                  {idx < partyDraft.length - 1 && (
                    <button
                      type="button"
                      onClick={() => toggleSeparator(idx)}
                      className={`w-full py-0.5 rounded-full flex items-center justify-center gap-1 text-[8px] font-black transition ${
                        hasSepAfter
                          ? 'bg-rose-500/25 border border-rose-400/70 text-rose-200'
                          : 'bg-transparent hover:bg-slate-800/60 text-slate-500'
                      }`}
                    >
                      {hasSepAfter ? '━━ ✕ パーティー区切り（タップで連結） ━━' : '· · · 同じ班で行動中（タップで区切る） · · ·'}
                    </button>
                  )}
                </React.Fragment>
              );
            }

            const def = JOB_DEFINITIONS[member.jobId];
            const rMeta = RARITY_META[member.rarity];
            const slotMeta = getSlotRoleLabel(idx, squadIds);
            const isSelected = selectedIdx === idx;
            const effHp = Math.round(def.maxHp * rMeta.statMult);
            const effAtk = Math.round(def.atk * rMeta.statMult);
            const effDef = Math.round(def.def * rMeta.statMult);
            const effSpd = (def.speed * rMeta.speedMult).toFixed(1);

            return (
              <React.Fragment key={member.id}>
                <div
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    setDragPayload({ kind: 'hero', idx });
                  }}
                  onDragOver={(e) => {
                    if (dragPayload?.kind === 'hero') {
                      e.preventDefault();
                      setDragOver({ kind: 'hero', idx });
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnHero(idx);
                  }}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOver(null);
                  }}
                  onClick={() => handleTapSlot(idx)}
                  className={`p-1.5 rounded-xl border flex items-center gap-1.5 cursor-grab active:cursor-grabbing transition ${
                    isSelected
                      ? 'bg-amber-950/60 border-amber-400 ring-2 ring-amber-400/70'
                      : dragOver?.kind === 'hero' && dragOver.idx === idx
                      ? 'bg-cyan-950/70 border-cyan-300 ring-2 ring-cyan-400'
                      : `bg-dungeon-900/95 hover:border-cyan-400/70 ${rMeta.borderClass}`
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-200 border border-slate-600'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <div
                    className="w-9 h-9 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0"
                    style={{ borderColor: def.accentColor }}
                  >
                    <HeroSprite
                      jobId={member.jobId}
                      pose={member.rarity === 'C' ? 'pinch' : 'idle'}
                      alt={member.name}
                      className="w-8 h-8 pointer-events-none"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span
                        className={`px-1 py-0.2 rounded text-[7px] font-black shrink-0 ${rMeta.badgeClass}`}
                      >
                        {member.rarity}
                      </span>
                      <span className="text-[11px] font-black text-white truncate">
                        {member.name}
                      </span>
                      <span className="text-[8.5px] font-bold text-slate-300 shrink-0">
                        {def.emoji}{def.name}
                      </span>
                      {member.carriedOver && (
                        <span className="px-1 py-0.2 rounded bg-cyan-500/25 border border-cyan-400/70 text-[7px] font-black text-cyan-200 shrink-0">
                          生存引継
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[7.5px] text-slate-300 mt-0.5 tabular-nums">
                      <span>HP:{effHp}</span>
                      <span>ATK:{effAtk}</span>
                      <span>DEF:{effDef}</span>
                      <span>SPD:{effSpd}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span
                        className={`px-1 py-0.2 rounded-full border text-[7px] font-black shrink-0 ${slotMeta.color}`}
                      >
                        {slotMeta.role}
                      </span>
                      <span
                        className={`text-[7.5px] truncate font-bold ${
                          member.rarity === 'SSR'
                            ? 'text-amber-300'
                            : member.rarity === 'C'
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        【{member.talentTitle}】
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {dismissRemaining > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIdx(null);
                          onDismissMember(idx);
                        }}
                        className="px-1.5 py-1.5 rounded-lg bg-rose-950/85 border border-rose-500/70 text-rose-200 text-[8.5px] font-black hover:bg-rose-600 hover:text-white active:scale-95 transition"
                        title={`${member.name}を解雇する（残り${dismissRemaining}回）`}
                      >
                        解雇
                      </button>
                    )}
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          setSelectedIdx(null);
                          onReorderDraft(idx, idx - 1);
                        }}
                        className="w-5 h-4 rounded bg-dungeon-850 border border-slate-600 text-[8px] text-slate-200 disabled:opacity-25 hover:border-cyan-400"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={idx === partyDraft.length - 1}
                        onClick={() => {
                          setSelectedIdx(null);
                          onReorderDraft(idx, idx + 1);
                        }}
                        className="w-5 h-4 rounded bg-dungeon-850 border border-slate-600 text-[8px] text-slate-200 disabled:opacity-25 hover:border-cyan-400"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                </div>

                {idx < partyDraft.length - 1 && (
                  <button
                    type="button"
                    onClick={() => toggleSeparator(idx)}
                    className={`w-full py-0.5 rounded-full flex items-center justify-center gap-1 text-[8px] font-black transition ${
                      hasSepAfter
                        ? 'bg-rose-500/25 border border-rose-400/70 text-rose-200'
                        : 'bg-transparent hover:bg-slate-800/60 text-slate-500'
                    }`}
                  >
                    {hasSepAfter ? '━━ ✕ パーティー区切り（タップで連結） ━━' : '· · · 同じ班で行動中（タップで区切る） · · ·'}
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 下部アクションボタン */}
      <div className="mt-2.5 pt-2 border-t border-slate-800 flex gap-2">
        <button
          type="button"
          onClick={onBackToLobby}
          className="px-3 py-2.5 rounded-xl bg-dungeon-850 border border-slate-600 text-slate-300 font-bold text-xs hover:bg-slate-800 active:scale-95 transition"
        >
          ← 戻る
        </button>
        {vacantCount > 0 ? (
          <button
            type="button"
            onClick={onHireAllVacant}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-sm shadow-[0_0_20px_rgba(52,211,153,0.45)] hover:brightness-110 active:scale-[0.98] transition"
          >
            🎲 空き枠 {vacantCount}名 をランダム雇用する！
          </button>
        ) : (
          <button
            type="button"
            onClick={onConfirmSortie}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 text-slate-950 font-black text-sm tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-[0.98] transition"
          >
            🚪 この編成で魔王城へ突入！
          </button>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { BG_ASSETS } from '../game/assets';
import { JOB_DEFINITIONS, MVP_JOB_IDS } from '../game/jobs';
import { getEnemyLevelScales, getMazeSizeForLevel } from '../game/mapGenerator';
import {
  ALL_ENEMY_CATALOG,
  ALL_ITEM_CATALOG,
  getRoyalArchiveBonus,
  ProgressionData,
} from '../game/progression';
import {
  MAP_PATTERN_LABELS,
  MapPattern,
  MAX_DUNGEON_LEVEL,
  PartyMemberDraft,
  RARITY_META,
} from '../game/types';
import { HeroSprite } from './HeroSprite';

interface LobbyScreenProps {
  mapPattern: MapPattern;
  dungeonLevel: number;
  progression: ProgressionData;
  debugMode: boolean;
  showDebugToggle?: boolean;
  bgmMuted: boolean;
  partyDraft: PartyMemberDraft[];
  onChangeMapPattern: (pattern: MapPattern) => void;
  onChangeDungeonLevel: (lv: number) => void;
  onResetDungeonLevel: () => void;
  onOpenCollection: () => void;
  onToggleDebug: () => void;
  onToggleMute: () => void;
  onRecruitAll: () => void;
  onStart: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  mapPattern,
  dungeonLevel,
  progression,
  debugMode,
  showDebugToggle = false,
  bgmMuted,
  partyDraft,
  onChangeMapPattern,
  onChangeDungeonLevel,
  onResetDungeonLevel,
  onOpenCollection,
  onToggleDebug,
  onToggleMute,
  onRecruitAll,
  onStart,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const archiveBonus = getRoyalArchiveBonus(progression);
  const discoveredCount =
    progression.seenEnemyIds.length + progression.collectedItemKeys.length;
  const totalCatalog = ALL_ENEMY_CATALOG.length + ALL_ITEM_CATALOG.length;

  const isNormal = mapPattern === 'NORMAL';
  const modeLabel = MAP_PATTERN_LABELS[mapPattern];
  const modeUnlocked = progression.maxUnlockedLevelByMode[mapPattern] ?? 1;
  const modeCleared = Boolean(progression.hasClearedAllByMode[mapPattern]);
  const maxSelectable = Math.min(MAX_DUNGEON_LEVEL, modeUnlocked);

  const scales = getEnemyLevelScales(dungeonLevel, mapPattern);
  const enemyMult =
    isNormal && dungeonLevel <= 1
      ? `x${scales.hpScale.toFixed(2)} (かんたん)`
      : !isNormal && dungeonLevel >= 9
      ? `x${scales.hpScale.toFixed(2)} (超激ムズ)`
      : `x${scales.hpScale.toFixed(2)}`;
  const itemMult = (1 + (dungeonLevel - 1) * 0.22).toFixed(2);
  const mazeSize = getMazeSizeForLevel(dungeonLevel);

  return (
    <div className="flex-1 flex flex-col justify-between p-3.5 overflow-y-auto thin-scroll">
      <div>
        {/* 上部バー */}
        <div className="flex justify-between items-center mb-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            className={`px-2 py-1 rounded-md text-[10px] font-bold border transition ${
              !bgmMuted
                ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                : 'bg-dungeon-850 border-slate-700 text-slate-400'
            }`}
          >
            {bgmMuted ? '🔇 BGM: OFF' : '🔊 BGM: ON'}
          </button>

          {showDebugToggle && (
            <button
              type="button"
              onClick={onToggleDebug}
              className={`px-2 py-1 rounded-md text-[10px] font-bold border transition ${
                debugMode
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-dungeon-850 border-slate-700 text-slate-400'
              }`}
            >
              🔧 デバッグ可視化: {debugMode ? 'ON' : 'OFF'}
            </button>
          )}
        </div>

        {/* タイトルバナー */}
        <div
          className="relative rounded-2xl overflow-hidden border border-amber-400/40 p-2.5 text-center bg-cover bg-center shadow-lg"
          style={{ backgroundImage: `url(${BG_ASSETS.corridor})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/65 to-dungeon-950/95" />
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500/35 to-cyan-500/25 border border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.35)] text-2xl mb-1">
              👑
            </div>
            <h1 className="text-xl font-black tracking-tight text-white drop-shadow">
              王様、ご指示を！
            </h1>
            <p className="text-[10.5px] text-cyan-300 font-bold mt-0.5">
              リアルタイム勇者監視＆メンタルケア指揮シミュレーション
            </p>
            <p className="text-[9.5px] text-slate-300 mt-1 leading-snug">
              生存した勇者は次の階層へ引き継ぎ！（Lv・装備はリセット）
              <br />
              階層アップ時に1名だけ解雇→ランダム補充可能！全10階層制覇を目指せ！
            </p>
          </div>
        </div>

        {/* 魔王城マップタイプ選択：ノーマル / ハード（それぞれ Lv.1〜10！） */}
        <div className="mt-2.5">
          <div className="text-[10.5px] font-bold text-slate-300 mb-1 flex items-center gap-1">
            <span>🗺️</span>
            <span>魔王城マップタイプ（各 Lv.1〜{MAX_DUNGEON_LEVEL}）</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onChangeMapPattern('NORMAL');
              }}
              className={`p-2 rounded-xl border text-left transition ${
                mapPattern === 'NORMAL'
                  ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                  : 'bg-dungeon-900 border-slate-700/80 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-emerald-200">🛡️ ノーマル</span>
                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-black/50 text-emerald-300 tabular-nums">
                  {progression.hasClearedAllByMode.NORMAL
                    ? '👑制覇'
                    : `Lv.${progression.maxUnlockedLevelByMode.NORMAL}/${MAX_DUNGEON_LEVEL}`}
                </span>
              </div>
              <div className="text-[9.5px] text-slate-300 mt-0.5 leading-tight">
                比較的かんたん！宝箱が多く罠も控えめで爽快に攻略
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onChangeMapPattern('HARD');
              }}
              className={`p-2 rounded-xl border text-left transition ${
                mapPattern === 'HARD'
                  ? 'bg-rose-500/20 border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.32)]'
                  : 'bg-dungeon-900 border-slate-700/80 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-rose-200">🔥 ハード</span>
                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-black/50 text-rose-300 tabular-nums">
                  {progression.hasClearedAllByMode.HARD
                    ? '👑制覇'
                    : `Lv.${progression.maxUnlockedLevelByMode.HARD}/${MAX_DUNGEON_LEVEL}`}
                </span>
              </div>
              <div className="text-[9.5px] text-slate-300 mt-0.5 leading-tight">
                罠・ミミック・強敵＆災厄級が襲う本格サバイバル迷宮！
              </div>
            </button>
          </div>
        </div>

        {/* ダンジョンレベル(選択モードの Lv.1〜10)＆レベルリセット＆やりこみ図鑑バー */}
        <div className="mt-2.5 p-2 rounded-xl bg-gradient-to-r from-amber-950/45 via-dungeon-900 to-purple-950/45 border border-amber-500/45">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-black text-amber-300 flex items-center gap-1 flex-wrap">
                <span>
                  {isNormal ? '🛡️' : '🔥'} {modeLabel} Lv.1〜{MAX_DUNGEON_LEVEL}
                </span>
                {modeCleared && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black">
                    👑全制覇済
                  </span>
                )}
              </div>
              <div className="text-[9px] text-slate-300 mt-0.5 tabular-nums">
                広さ <strong className="text-cyan-300">{mazeSize}×{mazeSize}</strong> ／ 敵{' '}
                <strong className={isNormal ? 'text-emerald-300' : 'text-red-300'}>
                  {enemyMult}
                </strong>{' '}
                ／ 武装 <strong className="text-amber-300">x{itemMult}</strong>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={dungeonLevel <= 1}
                onClick={() => onChangeDungeonLevel(Math.max(1, dungeonLevel - 1))}
                className="w-7 h-7 rounded-lg bg-dungeon-850 border border-slate-600 text-white font-black text-sm disabled:opacity-35"
              >
                −
              </button>
              <div className="min-w-[60px] text-center px-1.5 py-1 rounded-lg bg-black/60 border border-amber-400/70 text-xs font-black text-amber-200 tabular-nums">
                Lv.{dungeonLevel}/{MAX_DUNGEON_LEVEL}
              </div>
              <button
                type="button"
                disabled={dungeonLevel >= maxSelectable}
                onClick={() => onChangeDungeonLevel(Math.min(maxSelectable, dungeonLevel + 1))}
                className="w-7 h-7 rounded-lg bg-dungeon-850 border border-slate-600 text-white font-black text-sm disabled:opacity-35"
              >
                ＋
              </button>
            </div>
          </div>

          <div className="mt-1.5 pt-1.5 border-t border-slate-700/60 flex items-center justify-between gap-1.5">
            <div className="text-[8.5px] text-cyan-200 leading-tight truncate">
              🏛️ 図鑑加護: HP+{archiveBonus.hpBonus} ATK+{archiveBonus.atkBonus} DEF+
              {archiveBonus.defBonus}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {(modeUnlocked > 1 || dungeonLevel > 1) &&
                (confirmReset ? (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetDungeonLevel();
                    }}
                    className="px-2 py-0.5 rounded-lg bg-rose-600 border border-rose-300 text-white text-[9px] font-black animate-pulse"
                    title={`${modeLabel}の解放レベルをLv.1へリセット確定`}
                  >
                    ⚠️ {modeLabel}Lv.1に戻す？
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-2 py-0.5 rounded-lg bg-dungeon-850 border border-slate-600 text-slate-300 text-[9px] font-bold hover:border-rose-400 hover:text-rose-200"
                    title={`${modeLabel}の解放レベルをLv.1へリセット（図鑑は保持）`}
                  >
                    ↺ Lvリセット
                  </button>
                ))}
              <button
                type="button"
                onClick={onOpenCollection}
                className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/70 text-amber-200 text-[9px] font-black hover:bg-amber-500/30 active:scale-95 transition"
              >
                📖 図鑑 {discoveredCount}/{totalCatalog}
              </button>
            </div>
          </div>
        </div>

        {/* パーティ編成（スタート画面は「全員再雇用」のみ！） */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1.5 gap-1">
            <span className="text-[11px] font-bold text-slate-200 truncate">
              ⚔️ 現在の勇者一行（6名）
            </span>
            <button
              type="button"
              onClick={onRecruitAll}
              className="shrink-0 text-[10px] px-2.5 py-0.5 rounded-full bg-gradient-to-r from-cyan-600/85 to-indigo-600/85 border border-cyan-300 text-white font-black hover:brightness-110 active:scale-95 transition shadow-[0_0_10px_rgba(34,211,238,0.3)]"
              title="全メンバー6名を総入れ替えで再雇用します"
            >
              🔄 再募集（全員入替）
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {partyDraft.map((member) => {
              const def = JOB_DEFINITIONS[member.jobId];
              const rMeta = RARITY_META[member.rarity];
              return (
                <div
                  key={member.id}
                  className={`relative p-1.5 rounded-xl bg-dungeon-900/95 border flex items-center gap-1.5 ${rMeta.borderClass}`}
                >
                  <div
                    className="w-10 h-10 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0"
                    style={{ borderColor: def.accentColor }}
                  >
                    <HeroSprite
                      jobId={member.jobId}
                      pose={member.rarity === 'C' ? 'pinch' : 'idle'}
                      alt={member.name}
                      className="w-9 h-9"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span
                        className={`px-1 py-0.2 rounded text-[7px] font-black leading-tight shrink-0 ${rMeta.badgeClass}`}
                      >
                        {member.rarity}
                      </span>
                      <span className="text-[10.5px] font-black text-white truncate">
                        {member.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className="text-[8.5px] text-amber-300 font-bold truncate">
                        {def.emoji}{def.name}
                      </span>
                      {member.carriedOver && (
                        <span className="text-[7px] px-1 rounded bg-cyan-500/25 border border-cyan-400/70 text-cyan-200 font-black shrink-0">
                          引継
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[7.5px] font-bold mt-0.5 truncate ${
                        member.rarity === 'SSR'
                          ? 'text-amber-300'
                          : member.rarity === 'C'
                          ? 'text-rose-400'
                          : 'text-slate-400'
                      }`}
                    >
                      【{member.talentTitle}】
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[8.5px] text-cyan-300/85 mt-1 text-right">
            全{MVP_JOB_IDS.length}職業・「🔄 再募集」で全メンバー総入れ替え！（個別解雇は階層アップ時1回のみ）
          </p>
        </div>
      </div>

      {/* 出撃ボタン */}
      <div className="mt-3 pt-2 border-t border-slate-800/80">
        <button
          type="button"
          onClick={onStart}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-500 text-slate-950 font-black text-sm tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.45)] hover:brightness-110 active:scale-[0.98] transition"
        >
          👑 {modeLabel} Lv.{dungeonLevel}/{MAX_DUNGEON_LEVEL} の編成を決めて出撃！
        </button>
      </div>
    </div>
  );
};

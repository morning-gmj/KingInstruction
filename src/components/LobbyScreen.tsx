import React from 'react';
import { BG_ASSETS } from '../game/assets';
import { JOB_DEFINITIONS, MVP_JOB_IDS } from '../game/jobs';
import {
  ALL_ENEMY_CATALOG,
  ALL_ITEM_CATALOG,
  getRoyalArchiveBonus,
  ProgressionData,
} from '../game/progression';
import { MapPattern, PartyMemberDraft } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface LobbyScreenProps {
  mapPattern: MapPattern;
  dungeonLevel: number;
  progression: ProgressionData;
  debugMode: boolean;
  bgmMuted: boolean;
  partyDraft: PartyMemberDraft[];
  onChangeMapPattern: (pattern: MapPattern) => void;
  onChangeDungeonLevel: (lv: number) => void;
  onOpenCollection: () => void;
  onToggleDebug: () => void;
  onToggleMute: () => void;
  onCyclePartySlot: (slotIndex: number) => void;
  onShuffleParty: () => void;
  onStart: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  mapPattern,
  dungeonLevel,
  progression,
  debugMode,
  bgmMuted,
  partyDraft,
  onChangeMapPattern,
  onChangeDungeonLevel,
  onOpenCollection,
  onToggleDebug,
  onToggleMute,
  onCyclePartySlot,
  onShuffleParty,
  onStart,
}) => {
  const archiveBonus = getRoyalArchiveBonus(progression);
  const discoveredCount =
    progression.seenEnemyIds.length + progression.collectedItemKeys.length;
  const totalCatalog = ALL_ENEMY_CATALOG.length + ALL_ITEM_CATALOG.length;
  const enemyMult = (1 + (dungeonLevel - 1) * 0.28).toFixed(2);
  const itemMult = (1 + (dungeonLevel - 1) * 0.34).toFixed(2);
  return (
    <div className="flex-1 flex flex-col justify-between p-4 overflow-y-auto thin-scroll">
      {/* 上部タイトル＆デバッグスイッチ */}
      <div>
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
        </div>

        <div
          className="relative rounded-2xl overflow-hidden border border-amber-400/40 p-3 text-center bg-cover bg-center shadow-lg"
          style={{ backgroundImage: `url(${BG_ASSETS.corridor})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/65 to-dungeon-950/95" />
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/35 to-cyan-500/25 border border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.35)] text-2xl mb-1.5">
              👑
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white drop-shadow">
              王様、ご指示を！
            </h1>
            <p className="text-[11px] text-cyan-300 font-bold mt-0.5">
              リアルタイム勇者監視＆メンタルケア指揮シミュレーション
            </p>
            <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">
              広大な100×100の魔王城大迷宮で壁を描き、怪しい壁を暴きながら
              <br />
              5分以内に「全員無事で」「1秒でも早く」魔王を討伐せよ！
            </p>
          </div>
        </div>

        {/* ダンジョンレベル＆やりこみ図鑑バー */}
        <div className="mt-3 p-2.5 rounded-xl bg-gradient-to-r from-amber-950/45 via-dungeon-900 to-purple-950/45 border border-amber-500/45">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-black text-amber-300 flex items-center gap-1">
                <span>🔥 挑戦ダンジョンレベル</span>
                <span className="text-[9px] text-slate-400 font-bold">
                  (解放済 Lv.{progression.maxUnlockedLevel})
                </span>
              </div>
              <div className="text-[9.5px] text-slate-300 mt-0.5 tabular-nums">
                敵強さ <strong className="text-red-300">x{enemyMult}</strong> ／ 武装強化{' '}
                <strong className="text-amber-300">x{itemMult}</strong>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={dungeonLevel <= 1}
                onClick={() => onChangeDungeonLevel(Math.max(1, dungeonLevel - 1))}
                className="w-7 h-7 rounded-lg bg-dungeon-850 border border-slate-600 text-white font-black text-sm disabled:opacity-35"
              >
                −
              </button>
              <div className="min-w-[54px] text-center px-1.5 py-1 rounded-lg bg-black/60 border border-amber-400/70 text-xs font-black text-amber-200 tabular-nums">
                Lv.{dungeonLevel}
              </div>
              <button
                type="button"
                disabled={dungeonLevel >= progression.maxUnlockedLevel}
                onClick={() =>
                  onChangeDungeonLevel(Math.min(progression.maxUnlockedLevel, dungeonLevel + 1))
                }
                className="w-7 h-7 rounded-lg bg-dungeon-850 border border-slate-600 text-white font-black text-sm disabled:opacity-35"
              >
                ＋
              </button>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-700/60 flex items-center justify-between gap-2">
            <div className="text-[9px] text-cyan-200 leading-tight">
              🏛️ 図鑑永続加護: HP+{archiveBonus.hpBonus} / ATK+{archiveBonus.atkBonus} / DEF+
              {archiveBonus.defBonus}
            </div>
            <button
              type="button"
              onClick={onOpenCollection}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/70 text-amber-200 text-[10px] font-black hover:bg-amber-500/30 active:scale-95 transition"
            >
              📖 やりこみ図鑑 {discoveredCount}/{totalCatalog}
            </button>
          </div>
        </div>

        {/* マップタイプ選択 */}
        <div className="mt-3">
          <div className="text-[11px] font-bold text-slate-300 mb-1.5 flex items-center gap-1">
            <span>🗺️</span>
            <span>魔王城マップタイプ</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeMapPattern('BALANCED')}
              className={`p-2.5 rounded-xl border text-left transition ${
                mapPattern === 'BALANCED'
                  ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.25)]'
                  : 'bg-dungeon-900 border-slate-700/80 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="text-xs font-black text-white">① バランス型</div>
              <div className="text-[10px] text-slate-300 mt-0.5 leading-tight">
                敵・宝箱・罠が程よく配置された標準的な魔王城
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeMapPattern('MAZE')}
              className={`p-2.5 rounded-xl border text-left transition ${
                mapPattern === 'MAZE'
                  ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.28)]'
                  : 'bg-dungeon-900 border-slate-700/80 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="text-xs font-black text-white">② 迷路・罠多め</div>
              <div className="text-[10px] text-slate-300 mt-0.5 leading-tight">
                罠・ミミック・隠し扉が多発！精査と盗賊・学者が鍵
              </div>
            </button>
          </div>
        </div>

        {/* パーティ編成（全16職・レベルごとにランダム入替＋ランダム命名！） */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-300">
              ⚔️ Lv.{dungeonLevel}の召集勇者（タップで職変更可）
            </span>
            <button
              type="button"
              onClick={onShuffleParty}
              className="text-[10px] px-2 py-0.5 rounded-full bg-dungeon-800 border border-slate-600 text-cyan-200 hover:border-cyan-400"
            >
              🎲 ランダム再召集
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {partyDraft.map((member, idx) => {
              const def = JOB_DEFINITIONS[member.jobId];
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onCyclePartySlot(idx)}
                  className="p-1.5 rounded-xl bg-dungeon-900/95 border border-slate-700/80 hover:border-cyan-400/70 text-left transition active:scale-[0.98] flex items-center gap-2"
                >
                  <div
                    className="w-10 h-10 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0"
                    style={{ borderColor: def.accentColor }}
                  >
                    <HeroSprite jobId={member.jobId} pose="idle" alt={member.name} className="w-9 h-9" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-white truncate">
                        {member.name}
                      </span>
                      <span className="text-[9px] text-amber-300 font-bold shrink-0">
                        {def.name} ↻
                      </span>
                    </div>
                    <p className="text-[8.5px] text-slate-400 mt-0.5 line-clamp-2 leading-tight">
                      {def.skillSummary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-[9px] text-cyan-300/85 mt-1 text-right">
            全{MVP_JOB_IDS.length}職業実装済・レベル毎にランダム入替＆出撃前に並び順を決定！
          </p>
        </div>
      </div>

      {/* 出撃ボタン＆遊び方ミニメモ */}
      <div className="mt-4 pt-2 border-t border-slate-800/80">
        <div className="grid grid-cols-3 gap-1 text-[9px] text-slate-400 mb-3 text-center">
          <div className="bg-dungeon-900/80 rounded-lg p-1.5 border border-slate-800">
            <div className="text-cyan-300 font-bold">📹 ザッピング</div>
            <div>カードで監視切替</div>
          </div>
          <div className="bg-dungeon-900/80 rounded-lg p-1.5 border border-slate-800">
            <div className="text-amber-300 font-bold">🔥 メンタルケア</div>
            <div>弱気は鼓舞か合流</div>
          </div>
          <div className="bg-dungeon-900/80 rounded-lg p-1.5 border border-slate-800">
            <div className="text-red-300 font-bold">🆘 緊急救出</div>
            <div>ピンチは救う/合流</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-500 text-slate-950 font-black text-base tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.45)] hover:brightness-110 active:scale-[0.98] transition"
        >
          👑 魔王城 Lv.{dungeonLevel} の並び順を決めて出撃！
        </button>
      </div>
    </div>
  );
};

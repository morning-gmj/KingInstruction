import React, { useState } from 'react';
import { getEnemySpriteUrl, getItemSpriteUrl } from '../game/assets';
import {
  ALL_ENEMY_CATALOG,
  ALL_ITEM_CATALOG,
  getRoyalArchiveBonus,
  ProgressionData,
} from '../game/progression';

interface CollectionModalProps {
  progression: ProgressionData;
  onClose: () => void;
}

function formatBestTime(sec: number | null): string {
  if (sec === null) return '--:--';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const CollectionModal: React.FC<CollectionModalProps> = ({
  progression,
  onClose,
}) => {
  const [tab, setTab] = useState<'ENEMIES' | 'ITEMS'>('ENEMIES');
  const bonus = getRoyalArchiveBonus(progression);
  const seenSet = new Set(progression.seenEnemyIds);
  const itemSet = new Set(progression.collectedItemKeys);
  const totalFound = seenSet.size + itemSet.size;
  const totalAll = ALL_ENEMY_CATALOG.length + ALL_ITEM_CATALOG.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[400px] max-h-[86vh] rounded-2xl bg-dungeon-950 border border-amber-400/60 shadow-[0_0_36px_rgba(245,158,11,0.3)] flex flex-col overflow-hidden">
        {/* ヘッダー */}
        <div className="px-3.5 py-2.5 bg-gradient-to-r from-amber-950/80 via-dungeon-900 to-cyan-950/70 border-b border-amber-500/40 flex items-center justify-between">
          <div>
            <div className="text-sm font-black text-amber-200 flex items-center gap-1.5">
              <span>📖</span>
              <span>王家のやりこみ図鑑</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-200 tabular-nums">
                {totalFound}/{totalAll}
              </span>
            </div>
            <div className="text-[9.5px] text-cyan-200 mt-0.5">
              図鑑永続加護: 全勇者 HP+{bonus.hpBonus} / ATK+{bonus.atkBonus} / DEF+{bonus.defBonus}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-dungeon-800 border border-slate-600 text-slate-200 font-black text-xs hover:border-amber-400"
          >
            ✕
          </button>
        </div>

        {/* 累計レコード */}
        <div className="grid grid-cols-4 gap-1 px-3 py-2 bg-dungeon-900/80 border-b border-slate-800 text-center">
          <div className="rounded-lg bg-slate-950/80 border border-slate-800 py-1">
            <div className="text-[8px] text-slate-400">到達Lv(N/H)</div>
            <div className="text-[10.5px] font-black text-amber-300 tabular-nums">
              {progression.maxUnlockedLevelByMode.NORMAL}/{progression.maxUnlockedLevelByMode.HARD}
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/80 border border-slate-800 py-1">
            <div className="text-[8px] text-slate-400">討伐回数</div>
            <div className="text-xs font-black text-emerald-300 tabular-nums">
              {progression.totalClears}回
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/80 border border-slate-800 py-1">
            <div className="text-[8px] text-slate-400">撃破魔物</div>
            <div className="text-xs font-black text-orange-300 tabular-nums">
              {progression.totalEnemiesDefeated}
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/80 border border-slate-800 py-1">
            <div className="text-[8px] text-slate-400">最速記録</div>
            <div className="text-xs font-black text-cyan-300 tabular-nums">
              {formatBestTime(progression.bestClearTimeSec)}
            </div>
          </div>
        </div>

        {/* タブ切替 */}
        <div className="grid grid-cols-2 gap-1.5 px-3 pt-2 pb-1.5">
          <button
            type="button"
            onClick={() => setTab('ENEMIES')}
            className={`py-1.5 rounded-xl text-[11px] font-black border transition ${
              tab === 'ENEMIES'
                ? 'bg-red-500/20 border-red-400 text-red-200'
                : 'bg-dungeon-900 border-slate-700 text-slate-400'
            }`}
          >
            👹 魔物図鑑 ({seenSet.size}/{ALL_ENEMY_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ITEMS')}
            className={`py-1.5 rounded-xl text-[11px] font-black border transition ${
              tab === 'ITEMS'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-dungeon-900 border-slate-700 text-slate-400'
            }`}
          >
            ⚔️ 宝物・武装図鑑 ({itemSet.size}/{ALL_ITEM_CATALOG.length})
          </button>
        </div>

        {/* 一覧グリッド */}
        <div className="flex-1 overflow-y-auto thin-scroll px-3 pb-3">
          {tab === 'ENEMIES' ? (
            <div className="grid grid-cols-3 gap-1.5">
              {ALL_ENEMY_CATALOG.map((entry) => {
                const discovered = seenSet.has(entry.spriteId);
                return (
                  <div
                    key={entry.spriteId}
                    className={`rounded-xl p-1.5 border flex flex-col items-center text-center ${
                      discovered
                        ? 'bg-dungeon-900/95 border-slate-700/90'
                        : 'bg-slate-950/80 border-slate-800/80 opacity-65'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg bg-black/60 border border-slate-800 flex items-center justify-center overflow-hidden">
                      <img
                        src={getEnemySpriteUrl(entry.spriteId)}
                        alt={discovered ? entry.name : '未発見'}
                        className={`w-11 h-11 object-contain ${
                          discovered ? '' : 'brightness-0 opacity-40'
                        }`}
                      />
                    </div>
                    <div className="text-[9px] font-black text-white mt-1 line-clamp-1 w-full">
                      {discovered ? entry.name : '？？？'}
                    </div>
                    <div className="text-[8px] text-purple-300 font-bold">
                      {entry.tierLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_ITEM_CATALOG.map((entry) => {
                const discovered = itemSet.has(entry.spriteKey);
                return (
                  <div
                    key={entry.spriteKey}
                    className={`rounded-xl p-2 border flex items-center gap-2 ${
                      discovered
                        ? entry.isEquip
                          ? 'bg-amber-950/25 border-amber-500/40'
                          : 'bg-cyan-950/25 border-cyan-500/40'
                        : 'bg-slate-950/80 border-slate-800/80 opacity-60'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-black/60 border border-slate-800 flex items-center justify-center shrink-0">
                      <img
                        src={getItemSpriteUrl(entry.spriteKey)}
                        alt={discovered ? entry.name : '未発見'}
                        className={`w-9 h-9 object-contain ${
                          discovered ? '' : 'brightness-0 opacity-40'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-black text-white truncate">
                        {discovered ? entry.name : '？？？'}
                      </div>
                      <div className="text-[8.5px] text-amber-200/90 line-clamp-2 leading-tight mt-0.5">
                        {discovered ? entry.desc : '迷宮の宝箱や強敵から発見しよう'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

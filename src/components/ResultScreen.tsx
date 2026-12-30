import React from 'react';
import { GameState, MAP_PATTERN_LABELS, MAX_DUNGEON_LEVEL } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface ResultScreenProps {
  state: GameState;
  unlockInfo: { newUnlockedLevel: boolean; newCatalogCount: number } | null;
  onNextLevel: () => void;
  onOpenEnding: () => void;
  onRematch: () => void;
  onBackToLobby: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}分${s.toString().padStart(2, '0')}秒`;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  state,
  unlockInfo,
  onNextLevel,
  onOpenEnding,
  onRematch,
  onBackToLobby,
}) => {
  const result = state.result;
  if (!result) return null;
  const isFinalLevelClear = result.victory && state.dungeonLevel >= MAX_DUNGEON_LEVEL;
  const modeLabel = MAP_PATTERN_LABELS[state.mapPattern];

  const rankColors: Record<typeof result.rank, string> = {
    S: 'from-amber-300 via-yellow-400 to-amber-500 text-amber-200 border-amber-300 shadow-[0_0_30px_rgba(245,158,11,0.55)]',
    A: 'from-cyan-300 to-sky-500 text-cyan-200 border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.4)]',
    B: 'from-emerald-300 to-teal-500 text-emerald-200 border-emerald-400',
    C: 'from-slate-400 to-slate-500 text-slate-200 border-slate-500',
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 overflow-y-auto thin-scroll">
      <div>
        {/* 勝敗ヘッダー */}
        <div className="text-center pt-1">
          <div className="text-xs font-black tracking-widest uppercase text-cyan-300">
            {modeLabel} 魔王城 Lv.{state.dungeonLevel}/{MAX_DUNGEON_LEVEL} — {result.victory ? 'VICTORY 魔王討伐成功！' : 'DEFEAT 遠征失敗...'}
          </div>

          {(isFinalLevelClear || unlockInfo?.newUnlockedLevel || (unlockInfo && unlockInfo.newCatalogCount > 0)) && (
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
              {isFinalLevelClear ? (
                <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 text-slate-950 text-[10px] font-black shadow animate-bounce">
                  👑 {modeLabel} 全{MAX_DUNGEON_LEVEL}階層 完全制覇!! エンディング解放!!
                </span>
              ) : (
                unlockInfo?.newUnlockedLevel && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow animate-bounce">
                    🎉 {modeLabel} Lv.{state.dungeonLevel + 1}/{MAX_DUNGEON_LEVEL} 解放!!
                  </span>
                )
              )}
              {unlockInfo && unlockInfo.newCatalogCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/25 border border-cyan-400 text-cyan-200 text-[10px] font-black">
                  📖 図鑑 NEW +{unlockInfo.newCatalogCount}件（永続強化UP!）
                </span>
              )}
            </div>
          )}

          {/* 総合ランク */}
          <div className="my-2.5 flex items-center justify-center gap-4">
            <div
              className={`w-20 h-20 rounded-2xl border-2 bg-dungeon-900 flex flex-col items-center justify-center ${rankColors[result.rank]}`}
            >
              <span className="text-[10px] font-bold opacity-80">RANK</span>
              <span className="text-4xl font-black leading-none">{result.rank}</span>
            </div>

            <div className="text-left flex-1 min-w-0">
              <div className="text-[10px] text-amber-300 font-bold">👑 獲得した王様称号</div>
              <div className="text-base font-black text-white leading-tight mt-0.5">
                「{result.title}」
              </div>
              <p className="text-[10px] text-slate-300 mt-1 leading-snug">
                {result.titleDesc}
              </p>
            </div>
          </div>
        </div>

        {/* 主要スコア指標 */}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-slate-700/80">
            <div className="text-[10px] text-slate-400">⏱ クリアタイム</div>
            <div className="text-base font-black text-cyan-200 tabular-nums">
              {formatTime(result.clearTimeSec)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-slate-700/80">
            <div className="text-[10px] text-slate-400">❤️ 生存人数 / 平均残HP</div>
            <div className="text-base font-black text-emerald-300 tabular-nums">
              {result.survivors}/{result.totalHeroes}人{' '}
              <span className="text-xs text-slate-300">({result.avgHpPercent}%)</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-slate-700/80">
            <div className="text-[10px] text-slate-400">🆘 救出回数</div>
            <div className="text-base font-black text-amber-300 tabular-nums">
              {result.rescueCount} 回
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-slate-700/80">
            <div className="text-[10px] text-slate-400">⚔️ 総武装 / 発見壁</div>
            <div className="text-base font-black text-purple-300 tabular-nums">
              武装{result.totalEquipsCount}{' '}
              <span className="text-xs text-amber-200">(🧱{result.mappedWallsCount})</span>
            </div>
          </div>
        </div>

        {/* 勇者一行の戦績＆ミニ称号 */}
        <div className="mt-3">
          <div className="text-[11px] font-bold text-slate-300 mb-1.5">
            📜 勇者一行の遠征レポート
          </div>
          <div className="flex flex-col gap-1.5">
            {state.heroes.map((h) => {
              const hpPct = Math.max(0, Math.round((h.hp / h.maxHp) * 100));
              return (
                <div
                  key={h.id}
                  className="px-2.5 py-1.5 rounded-xl bg-dungeon-900/90 border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0"
                      style={{ borderColor: h.accentColor }}
                    >
                      <HeroSprite
                        jobId={h.jobId}
                        pose={h.hp <= 0 ? 'pinch' : result.victory ? 'attack' : 'idle'}
                        dead={h.hp <= 0}
                        className="w-8 h-8"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{h.name}</span>
                        <span className="text-[9px] font-black text-amber-300 tabular-nums">
                          Lv.{h.level}
                        </span>
                        <span className="text-[9px] text-slate-400">{h.jobName}</span>
                      </div>
                      <div className="text-[9px] text-amber-300 truncate">
                        {result.heroBadges[h.id]}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 text-[10px] tabular-nums">
                    <div className={h.hp <= 0 ? 'text-red-400 font-bold' : 'text-emerald-300 font-bold'}>
                      {h.hp <= 0 ? '戦闘不能' : `HP ${hpPct}%`}
                    </div>
                    <div className="text-[9px] text-slate-400">
                      与ダメ {h.stats.damageDealt} / 撃破 {h.stats.enemiesDefeated}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* エンディング・次のレベル・再戦＆ロビーボタン */}
      <div className="mt-4 pt-2 border-t border-slate-800 flex flex-col gap-2">
        {result.victory && !isFinalLevelClear && (
          <div className="text-center text-[9.5px] font-bold text-cyan-200 bg-cyan-950/50 border border-cyan-500/40 rounded-lg py-1 px-2">
            ✨ 生存した <strong className="text-amber-300">{result.survivors}名</strong> が次の階層へ引き継がれます！（Lv・アイテムはリセット／次階層前に1名まで解雇可）
          </div>
        )}
        {isFinalLevelClear ? (
          <button
            type="button"
            onClick={onOpenEnding}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 font-black text-sm shadow-[0_0_28px_rgba(250,204,21,0.65)] hover:brightness-110 active:scale-[0.98] transition animate-pulse"
          >
            👑 エンディングへ進む！（{modeLabel} 全{MAX_DUNGEON_LEVEL}階層完全制覇!!）
          </button>
        ) : result.victory ? (
          <button
            type="button"
            onClick={onNextLevel}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 text-slate-950 font-black text-sm shadow-[0_0_24px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-[0.98] transition"
          >
            🔥 生存者を引き継いで {modeLabel} Lv.{state.dungeonLevel + 1}/{MAX_DUNGEON_LEVEL} へ！
          </button>
        ) : null}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex-1 py-2.5 rounded-xl bg-dungeon-850 border border-slate-600 text-slate-200 font-bold text-xs hover:bg-slate-800 active:scale-95 transition"
          >
            🏰 編成・図鑑へ
          </button>
          <button
            type="button"
            onClick={onRematch}
            className="flex-[1.3] py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-100 font-black text-xs hover:bg-cyan-500/30 active:scale-95 transition"
          >
            ⚔️ Lv.{state.dungeonLevel} を再戦
          </button>
        </div>
      </div>
    </div>
  );
};

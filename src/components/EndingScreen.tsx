import React from 'react';
import { BG_ASSETS } from '../game/assets';
import {
  ALL_ENEMY_CATALOG,
  ALL_ITEM_CATALOG,
  ProgressionData,
} from '../game/progression';
import { GameState, MAP_PATTERN_LABELS, MAX_DUNGEON_LEVEL, RARITY_META } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface EndingScreenProps {
  state: GameState;
  progression: ProgressionData;
  onStartNewGamePlus: () => void;
  onBackToLobby: () => void;
}

function formatTime(sec: number | null): string {
  if (sec === null) return '--:--';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}分${s.toString().padStart(2, '0')}秒`;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  state,
  progression,
  onStartNewGamePlus,
  onBackToLobby,
}) => {
  const discoveredCount =
    progression.seenEnemyIds.length + progression.collectedItemKeys.length;
  const totalCatalog = ALL_ENEMY_CATALOG.length + ALL_ITEM_CATALOG.length;
  const catalogPct = Math.round((discoveredCount / Math.max(1, totalCatalog)) * 100);
  const leaderHero = state.heroes.find((h) => h.hp > 0) ?? state.heroes[0];
  const modeLabel = MAP_PATTERN_LABELS[state.mapPattern];

  return (
    <div className="relative flex-1 flex flex-col justify-between overflow-y-auto thin-scroll p-4 bg-slate-950">
      {/* 祝福の黄金＆星降る背景 */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30 pointer-events-none"
        style={{ backgroundImage: `url(${BG_ASSETS.throne})` }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(250,204,21,0.32), rgba(15,23,42,0.92) 60%, rgba(2,6,23,0.98) 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* 王冠エンブレム */}
        <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/80 text-[10px] font-black tracking-[0.2em] text-amber-200 uppercase shadow-[0_0_20px_rgba(250,204,21,0.4)]">
          <span>✨ GRAND ENDING ✨</span>
        </div>

        <div className="mt-3 w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 border-2 border-yellow-100 flex items-center justify-center text-4xl shadow-[0_0_40px_rgba(250,204,21,0.75)] animate-floatSlow">
          👑
        </div>

        <h1 className="mt-3 text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 drop-shadow">
          {modeLabel} 全{MAX_DUNGEON_LEVEL}階層・完全制覇!!
        </h1>
        <p className="text-xs font-black text-cyan-200 mt-1">
          {state.mapPattern === 'NORMAL'
            ? '魔王ヴァルゴスは滅び、王国に平和が訪れた！（次は🔥ハードにも挑戦！）'
            : '最高難度ハードの魔王ヴァルゴスを完全討伐！伝説の王として永遠に語り継がれる！'}
        </p>

        {/* 凱旋パーティ6名勢揃い */}
        <div className="mt-4 w-full p-3 rounded-2xl bg-slate-900/80 border border-amber-400/50 shadow-xl">
          <div className="text-[10px] font-black text-amber-300 mb-2">
            🏆 伝説の{modeLabel} 魔王城 Lv.{MAX_DUNGEON_LEVEL} 凱旋パーティ
          </div>
          <div className="grid grid-cols-6 gap-1">
            {state.heroes.map((h) => (
              <div
                key={h.id}
                className={`flex flex-col items-center p-1 rounded-xl border bg-slate-950/80 ${RARITY_META[h.rarity].borderClass}`}
              >
                <HeroSprite
                  jobId={h.jobId}
                  pose="attack"
                  dead={h.hp <= 0}
                  className="w-10 h-10 drop-shadow-[0_3px_6px_black]"
                />
                <span className="text-[8px] font-black text-white truncate w-full text-center mt-0.5">
                  {h.name}
                </span>
                <span className="text-[7px] font-bold text-amber-300 tabular-nums">
                  Lv.{h.level}
                </span>
              </div>
            ))}
          </div>

          {/* 凱旋エピローグセリフ */}
          <div className="mt-3 p-2.5 rounded-xl bg-black/65 border border-cyan-400/45 text-left">
            <div className="text-[9.5px] font-black text-cyan-300 mb-0.5">
              💬 {leaderHero ? `${leaderHero.name}（${leaderHero.jobName}）` : '勇者一行'}より王様へ
            </div>
            <p className="text-[11px] text-slate-100 leading-relaxed font-bold">
              「王様！頼りない俺たちを最後まで見守り、的確なご指示と鼓舞をくださり本当にありがとうございました！
              <br />
              全{MAX_DUNGEON_LEVEL}階層の果てに魔王を討ち果たせたのは、紛れもなく王様のおかげです！王国へ凱旋しましょう！！」
            </p>
          </div>
        </div>

        {/* 歴代通算レコード */}
        <div className="mt-3 w-full grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-amber-400/40">
            <div className="text-[9.5px] text-slate-400">🏆 累計討伐勝利数</div>
            <div className="text-base font-black text-amber-300 tabular-nums">
              {progression.totalClears} 回
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-cyan-400/40">
            <div className="text-[9.5px] text-slate-400">📖 やりこみ図鑑達成率</div>
            <div className="text-base font-black text-cyan-200 tabular-nums">
              {catalogPct}% <span className="text-[10px] text-slate-300">({discoveredCount}/{totalCatalog})</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-purple-400/40">
            <div className="text-[9.5px] text-slate-400">⚔️ 総撃破モンスター</div>
            <div className="text-base font-black text-purple-200 tabular-nums">
              {progression.totalEnemiesDefeated} 体
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-dungeon-900/90 border border-emerald-400/40">
            <div className="text-[9.5px] text-slate-400">⚡ 最速クリア / 総救出</div>
            <div className="text-sm font-black text-emerald-300 tabular-nums">
              {formatTime(progression.bestClearTimeSec)} / {progression.totalRescues}救出
            </div>
          </div>
        </div>

        {/* スタッフロール風メッセージ */}
        <div className="mt-4 py-2 px-3 rounded-xl bg-amber-950/35 border border-amber-500/35 text-[10px] text-amber-100/90 leading-relaxed">
          <div className="font-black text-amber-300 tracking-widest mb-0.5">
            THANK YOU FOR PLAYING!!
          </div>
          『王様、ご指示を！』を完全制覇いただきありがとうございます！
          <br />
          図鑑コンプリートや、Lv.1からの新たな勇者ガチャ2周目もお楽しみください。
        </div>
      </div>

      {/* 下部ボタン */}
      <div className="relative z-10 mt-4 pt-2 border-t border-amber-500/30 flex flex-col gap-2">
        <button
          type="button"
          onClick={onStartNewGamePlus}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 font-black text-sm shadow-[0_0_24px_rgba(250,204,21,0.55)] hover:brightness-110 active:scale-[0.98] transition"
        >
          🔁 {modeLabel}をLv.1から2周目開始（レベルリセット）
        </button>
        <button
          type="button"
          onClick={onBackToLobby}
          className="w-full py-2.5 rounded-xl bg-dungeon-850 border border-slate-600 text-slate-200 font-bold text-xs hover:bg-slate-800 active:scale-95 transition"
        >
          🏰 ロビー・やりこみ図鑑へ戻る（Lv.10解放のまま）
        </button>
      </div>
    </div>
  );
};

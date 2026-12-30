import React, { useEffect, useState } from 'react';
import { BG_ASSETS, getDemonLordSpriteUrl } from '../game/assets';
import { DEMON_LORD_FORM_NAMES, GameState } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface BossIntroCutsceneProps {
  state: GameState;
  onComplete: () => void;
}

/**
 * 魔王戦直前のシネマティックアニメーション：
 * Stage 0 (0.0s〜1.8s): 魔王を発見した勇者の劇的クローズアップ！
 * Stage 1 (1.8s〜3.5s): 玉座の間へズームし、超カッコいい魔王ヴァルゴスが降臨！
 * Stage 2 (3.5s〜4.5s): 生存勇者全員が集結→フラッシュで完全オート最終決戦へ突入！
 */
export const BossIntroCutscene: React.FC<BossIntroCutsceneProps> = ({
  state,
  onComplete,
}) => {
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const boss = state.bossBattle;
  const discoverer =
    state.heroes.find((h) => h.id === boss?.discoveredByHeroId) ??
    state.heroes.find((h) => h.hp > 0) ??
    state.heroes[0];
  const survivors = state.heroes.filter((h) => h.hp > 0);
  const timedOut = Boolean(boss?.timedOut);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage(1), 1850);
    const t2 = window.setTimeout(() => setStage(2), 3550);
    const t3 = window.setTimeout(() => setStage(3), 4300);
    const t4 = window.setTimeout(() => onComplete(), 4750);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className="relative flex-1 flex flex-col items-center justify-between overflow-hidden bg-black cursor-pointer select-none"
    >
      {/* 背景：玉座の間（Stage 1 以降で迫力ズームイン） */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-all duration-[1600ms] ease-out ${
          stage === 0
            ? 'scale-100 opacity-35 blur-[2px]'
            : stage === 1
            ? 'scale-110 opacity-75'
            : 'scale-125 opacity-85'
        }`}
        style={{ backgroundImage: `url(${BG_ASSETS.throne})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-purple-950/75 via-black/45 to-black/90 pointer-events-none" />

      {/* 紫電＆集中線エフェクト */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          background:
            stage === 0
              ? 'repeating-conic-gradient(from 0deg, rgba(34,211,238,0.18) 0deg 4deg, transparent 4deg 14deg)'
              : 'repeating-conic-gradient(from 10deg, rgba(168,85,247,0.26) 0deg 5deg, transparent 5deg 15deg)',
        }}
      />

      {/* 上部スキップ＆テロップ */}
      <div className="relative z-30 w-full px-4 pt-5 flex items-start justify-between">
        <div>
          <span
            className={`inline-block px-2 py-0.5 rounded text-[10px] font-black tracking-widest ${
              stage === 0
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-purple-600 text-white animate-pulse'
            }`}
          >
            {stage === 0
              ? timedOut
                ? 'TIME UP — 魔王覚醒'
                : 'DISCOVERY!! 魔王発見'
              : 'FINAL BOSS APPEARANCE'}
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onComplete();
          }}
          className="px-2.5 py-1 rounded-full bg-black/75 border border-slate-500 text-slate-200 text-[10px] font-bold hover:border-cyan-400"
        >
          スキップ ⏭
        </button>
      </div>

      {/* === Stage 0: 魔王を発見したキャラクターの特大クローズアップ！ === */}
      {stage === 0 && discoverer && (
        <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-5 text-center">
          <div className="text-xs font-black text-cyan-300 tracking-widest mb-2 animate-pulse">
            {timedOut ? '⏰ 制限時間超過！玉座の間へ強制転移！' : '⚡ 魔王の玉座を発見した！！'}
          </div>

          {/* 発見者クローズアップフレーム */}
          <div
            className="relative w-44 h-44 rounded-3xl border-4 bg-gradient-to-b from-cyan-950/90 via-slate-950/95 to-purple-950/95 flex items-center justify-center shadow-[0_0_50px_rgba(34,211,238,0.65)] animate-shake"
            style={{ borderColor: discoverer.accentColor }}
          >
            <HeroSprite
              jobId={discoverer.jobId}
              pose="attack"
              alt={discoverer.name}
              className="w-40 h-40 drop-shadow-[0_10px_18px_rgba(0,0,0,0.95)]"
            />
            <span className="absolute -bottom-3 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black shadow-lg">
              発見者：{discoverer.name}（{discoverer.jobName}）
            </span>
          </div>

          <div className="mt-7 p-3 rounded-2xl bg-black/85 border-2 border-cyan-400/80 text-white text-sm font-black leading-snug shadow-2xl max-w-[340px]">
            {timedOut
              ? `「うわっ、時間が尽きた…！魔王が完全に目を覚ましたぞ！みんな構えろ！！」`
              : `「見つけたぞ…ここが魔王の玉座だ！！王様、みんな、今すぐ集結してくれーーっ！！」`}
          </div>
        </div>
      )}

      {/* === Stage 1 & 2: 超カッコいい魔王ヴァルゴス降臨＆生存パーティ集結 === */}
      {stage >= 1 && (
        <div className="relative z-20 flex-1 w-full flex flex-col items-center justify-center px-4 text-center">
          <div className="relative">
            {/* 魔王の紫紅オーラ */}
            <div className="absolute inset-0 rounded-full bg-purple-600/35 blur-3xl animate-pulse" />
            <img
              src={getDemonLordSpriteUrl(state.demonLordAwakening)}
              alt={boss?.bossName ?? '魔王ヴァルゴス'}
              className={`relative w-64 h-64 object-contain drop-shadow-[0_0_38px_rgba(192,38,211,0.95)] transition-transform duration-700 ${
                stage === 1 ? 'scale-105 animate-floatSlow' : 'scale-110'
              }`}
            />
          </div>

          <div className="mt-1">
            <div className="text-[11px] font-black tracking-[0.2em] text-rose-400 uppercase">
              第{['I', 'II', 'III', 'IV', 'V'][Math.min(4, Math.max(0, state.demonLordAwakening - 1))]}形態：{DEMON_LORD_FORM_NAMES[Math.min(4, Math.max(0, state.demonLordAwakening - 1))]} · POWER {Math.round(state.demonLordPower)}%
            </div>
            <h2 className="text-xl font-black text-white drop-shadow-[0_4px_14px_rgba(168,85,247,0.95)]">
              {boss?.bossName ?? '魔王ヴァルゴス'}
            </h2>
          </div>

          <div className="mt-2.5 px-4 py-2 rounded-2xl bg-purple-950/90 border border-purple-400/80 text-purple-100 text-xs font-bold shadow-xl max-w-[340px]">
            「よくぞこの玉座まで辿り着いたな、王の駒どもよ……
            <br />
            己の無力さと絶望を、その身に刻んでやろう！」
          </div>

          {/* Stage 2: 生存メンバー全員集結 */}
          <div
            className={`mt-4 flex items-end justify-center gap-1.5 transition-all duration-500 ${
              stage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            {survivors.map((h) => (
              <div key={h.id} className="flex flex-col items-center">
                <HeroSprite
                  jobId={h.jobId}
                  pose="attack"
                  className="w-12 h-12 drop-shadow-[0_4px_8px_black]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 下部ステータス */}
      <div className="relative z-30 pb-5 text-[10px] font-bold text-slate-300 tracking-wider">
        {stage >= 2 ? '⚔️ 最終決戦（完全オートバトル）開始！' : '👑 王様は玉座から決戦を見届けよ'}
      </div>

      {/* 突入フラッシュ */}
      <div
        className={`absolute inset-0 z-40 pointer-events-none bg-gradient-to-b from-purple-300 via-white to-rose-300 transition-opacity duration-400 ${
          stage >= 3 ? 'opacity-95' : 'opacity-0'
        }`}
      />
    </div>
  );
};

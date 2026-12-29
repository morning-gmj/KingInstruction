import React, { useEffect, useState } from 'react';
import { BG_ASSETS } from '../game/assets';
import { Hero } from '../game/types';
import { HeroSprite } from './HeroSprite';

interface CastleGateIntroProps {
  heroes: Hero[];
  onComplete: () => void;
}

/**
 * 出撃直後に再生される「魔王城の大城門が開き、勇者6人が門をくぐって突入する」アニメーション。
 * 約3.4秒で自動終了し、タップまたはスキップボタンで即探索開始できる。
 */
export const CastleGateIntro: React.FC<CastleGateIntroProps> = ({
  heroes,
  onComplete,
}) => {
  // stage: 0=閉門(0ms) -> 1=開門(450ms) -> 2=6人が城門をくぐって奥へ突入(1250ms) -> 3=フラッシュ遷移(2950ms) -> 完了(3450ms)
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage(1), 420);
    const t2 = window.setTimeout(() => setStage(2), 1250);
    const t3 = window.setTimeout(() => setStage(3), 2950);
    const t4 = window.setTimeout(() => onComplete(), 3450);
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
      className="relative flex-1 flex flex-col items-center justify-between overflow-hidden bg-dungeon-950 cursor-pointer select-none"
    >
      {/* 城門の向こう側に広がる魔王城の暗い石廊下（門が開くと見えてくる） */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-all duration-[1800ms] ease-out ${
          stage >= 2 ? 'scale-125 brightness-110' : 'scale-100 brightness-75'
        }`}
        style={{ backgroundImage: `url(${BG_ASSETS.corridor})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-purple-950/35 to-black/85 pointer-events-none" />

      {/* 城門が開いたときに溢れるシアン＆紫の光 */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 ${
          stage >= 1 ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(168,85,247,0.42), rgba(34,211,238,0.18) 38%, transparent 70%)',
        }}
      />

      {/* === 巨大な魔王城の城門フレーム＆観音開き大扉 === */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-transform duration-[1600ms] ease-in ${
          stage >= 2 ? 'scale-[1.28]' : stage === 1 ? 'animate-shake' : 'scale-100'
        }`}
      >
        <div className="relative w-[92%] h-[68%] flex flex-col items-center justify-center">
          {/* 城門の石アーチ上部と魔王紋章 */}
          <svg
            viewBox="0 0 360 110"
            className="w-full h-auto -mb-3 z-20 drop-shadow-[0_8px_16px_rgba(0,0,0,0.95)]"
          >
            <path
              d="M8 108 V56 Q180 -18 352 56 V108 H292 V68 Q180 22 68 68 V108 Z"
              fill="#1e293b"
              stroke="#020617"
              strokeWidth="6"
            />
            <path
              d="M148 34 Q120 12 128 2 Q148 18 164 26 Z"
              fill="#cbd5e1"
              stroke="#020617"
              strokeWidth="4"
            />
            <path
              d="M212 34 Q240 12 232 2 Q212 18 196 26 Z"
              fill="#cbd5e1"
              stroke="#020617"
              strokeWidth="4"
            />
            <polygon
              points="180,12 196,34 180,56 164,34"
              fill="#dc2626"
              stroke="#facc15"
              strokeWidth="4"
            />
          </svg>

          {/* 城門の左右石柱＋観音開き黒鉄扉 */}
          <div className="relative w-[86%] flex-1 flex overflow-hidden rounded-b-lg border-x-[14px] border-slate-800 shadow-[inset_0_0_40px_rgba(0,0,0,0.95)]">
            {/* 左の鉄扉（ギギギッと左へ開く） */}
            <div
              className={`w-1/2 h-full bg-gradient-to-r from-slate-900 via-[#1b1830] to-slate-800 border-r-2 border-amber-500/60 relative transition-transform duration-[1100ms] ease-in-out origin-left ${
                stage >= 1 ? '-translate-x-[92%]' : 'translate-x-0'
              }`}
            >
              <div className="absolute inset-3 border-2 border-slate-700/80 rounded" />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-4 border-amber-400 bg-slate-950 shadow" />
              <div className="absolute inset-x-0 top-1/3 h-2 bg-slate-950/80" />
              <div className="absolute inset-x-0 bottom-1/3 h-2 bg-slate-950/80" />
            </div>

            {/* 右の鉄扉（ギギギッと右へ開く） */}
            <div
              className={`w-1/2 h-full bg-gradient-to-l from-slate-900 via-[#1b1830] to-slate-800 border-l-2 border-amber-500/60 relative transition-transform duration-[1100ms] ease-in-out origin-right ${
                stage >= 1 ? 'translate-x-[92%]' : 'translate-x-0'
              }`}
            >
              <div className="absolute inset-3 border-2 border-slate-700/80 rounded" />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-4 border-amber-400 bg-slate-950 shadow" />
              <div className="absolute inset-x-0 top-1/3 h-2 bg-slate-950/80" />
              <div className="absolute inset-x-0 bottom-1/3 h-2 bg-slate-950/80" />
            </div>
          </div>

          {/* 左右の燃える松明 */}
          <span className="absolute left-1 top-[36%] text-3xl animate-pulse drop-shadow-[0_0_16px_rgba(249,115,22,0.95)] z-30">
            🔥
          </span>
          <span className="absolute right-1 top-[36%] text-3xl animate-pulse drop-shadow-[0_0_16px_rgba(249,115,22,0.95)] z-30">
            🔥
          </span>
        </div>
      </div>

      {/* 上部テロップ */}
      <div className="relative z-30 w-full px-4 pt-6 flex items-start justify-between">
        <div>
          <div className="inline-block px-2 py-0.5 rounded bg-purple-600/80 border border-purple-300 text-white text-[10px] font-black tracking-widest">
            DEMON CASTLE GATE
          </div>
          <h2 className="text-xl font-black text-white mt-1 drop-shadow-[0_3px_10px_black]">
            {stage === 0
              ? '魔王城・大城門'
              : stage === 1
              ? 'ゴゴゴゴ… 城門が開く!!'
              : 'いざ、魔王城へ突入!!'}
          </h2>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onComplete();
          }}
          className="px-2.5 py-1 rounded-full bg-black/70 border border-slate-500 text-slate-200 text-[10px] font-bold hover:border-cyan-400"
        >
          スキップ ⏭
        </button>
      </div>

      {/* === 城門をくぐって奥へ駆け込んでいく勇者一行6人！ === */}
      <div className="relative z-30 w-full pb-12 flex flex-col items-center">
        {/* 突入セリフ吹き出し */}
        <div
          className={`mb-3 px-3 py-1.5 rounded-2xl bg-black/85 border border-amber-400/80 text-amber-100 text-xs font-black shadow-xl transition-all duration-500 ${
            stage >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
          }`}
        >
          {stage === 1
            ? '「うわっ、門が開いた！すごく不気味だぞ…！」'
            : '「王様、行ってきます！魔王城へ突入だーーっ！！」'}
        </div>

        {/* 6人隊列が奥の城門へ吸い込まれていく立体アニメーション */}
        <div
          className={`flex items-end justify-center gap-1 transition-all duration-[1550ms] ease-in ${
            stage >= 2
              ? '-translate-y-44 scale-[0.38] opacity-15'
              : 'translate-y-0 scale-100 opacity-100'
          }`}
        >
          {heroes.map((h, idx) => (
            <div
              key={h.id}
              style={{
                transitionDelay: `${idx * 75}ms`,
              }}
              className={`flex flex-col items-center transition-transform duration-300 ${
                stage >= 2 ? 'animate-bounce' : 'animate-floatSlow'
              }`}
            >
              <HeroSprite
                jobId={h.jobId}
                pose={stage >= 2 ? 'attack' : 'idle'}
                alt={h.name}
                className="w-14 h-14 drop-shadow-[0_6px_10px_rgba(0,0,0,0.95)]"
              />
              <span className="text-[9px] font-black text-cyan-200 bg-black/75 px-1.5 rounded-full -mt-1">
                {h.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 突入完了時のシアン＆ホワイト・フェードフラッシュ */}
      <div
        className={`absolute inset-0 z-40 pointer-events-none bg-gradient-to-b from-cyan-200 via-white to-purple-300 transition-opacity duration-500 ${
          stage >= 3 ? 'opacity-95' : 'opacity-0'
        }`}
      />
    </div>
  );
};

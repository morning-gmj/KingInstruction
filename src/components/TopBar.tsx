import React, { useEffect, useRef } from 'react';
import { getDemonLordSpriteUrl } from '../game/assets';
import { tileIdx } from '../game/mapGenerator';
import {
  DEMON_LORD_FORM_NAMES,
  DEMON_LORD_MAX_OVERDRIVE_POWER,
  GameState,
  MAX_DUNGEON_LEVEL,
  SEEN_VISITED,
  TILE_FLOOR,
  TILE_HIDDEN_PASSAGE,
  TILE_SUSPICIOUS_WALL,
  TILE_WALL,
} from '../game/types';

interface TopBarProps {
  state: GameState;
  bgmMuted: boolean;
  showDebugToggle?: boolean;
  onToggleMute: () => void;
  onOpenMap: () => void;
  onToggleDebug: () => void;
  onDebugTriggerOverdrive?: () => void;
}

function formatElapsedTime(elapsed: number): string {
  const total = Math.max(0, Math.floor(elapsed));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  bgmMuted,
  showDebugToggle = false,
  onToggleMute,
  onOpenMap,
  onToggleDebug,
  onDebugTriggerOverdrive,
}) => {
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  const aliveCount = state.heroes.filter((h) => h.hp > 0).length;
  const totalCount = state.heroes.length;
  const demonPower = Math.round(state.demonLordPower);
  const isAssaulting = Boolean(state.demonLordAssault?.active);
  const isFinalOverdrive = isAssaulting || state.demonLordAwakening >= 5;
  const isDemonDanger = isFinalOverdrive || demonPower >= 175;
  const awakeIdx = Math.min(4, Math.max(0, state.demonLordAwakening - 1));
  const awakeRoman = ['I', 'II', 'III', 'IV', 'V'][awakeIdx];
  const awakeFormName = DEMON_LORD_FORM_NAMES[awakeIdx];
  const demonBarPct = isFinalOverdrive
    ? Math.min(
        100,
        Math.max(
          10,
          Math.round(
            (Math.log(Math.max(260, demonPower) / 260) /
              Math.log(DEMON_LORD_MAX_OVERDRIVE_POWER / 260)) *
              100
          )
        )
      )
    : Math.min(100, Math.max(8, Math.round(((demonPower - 100) / 160) * 100)));

  // 100×100 超ミニマップの軽量 Canvas 描画（44×44px）
  useEffect(() => {
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { maze } = state;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, w, h);

    const scaleX = w / maze.width;
    const scaleY = h / maze.height;

    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const idx = tileIdx(x, y, maze.width);
        const s = maze.seen[idx];
        if (s === 0 && !state.debugMode) continue;
        const t = maze.tiles[idx];

        if (t === TILE_WALL || t === TILE_SUSPICIOUS_WALL) {
          if (t === TILE_SUSPICIOUS_WALL && (maze.suspiciousSpotted[idx] || state.debugMode)) {
            ctx.fillStyle = '#facc15';
          } else {
            ctx.fillStyle = s > 0 ? '#64748b' : '#1e293b';
          }
        } else if (t === TILE_HIDDEN_PASSAGE) {
          ctx.fillStyle = '#22d3ee';
        } else if (t === TILE_FLOOR) {
          ctx.fillStyle = s === SEEN_VISITED ? '#334155' : '#172030';
        }
        ctx.fillRect(x * scaleX, y * scaleY, Math.ceil(scaleX), Math.ceil(scaleY));
      }
    }

    if (state.debugMode) {
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(state.demonLordPos.x * scaleX - 1.5, state.demonLordPos.y * scaleY - 1.5, 4, 4);
    }

    // 勇者ドット
    for (const hero of state.heroes) {
      if (hero.hp <= 0) continue;
      ctx.fillStyle = hero.isSos
        ? '#ef4444'
        : hero.id === state.selectedHeroId
        ? '#22d3ee'
        : '#f59e0b';
      ctx.fillRect(hero.position.x * scaleX - 1, hero.position.y * scaleY - 1, 3, 3);
    }
  }, [state]);

  return (
    <header className="h-[7.5%] min-h-[48px] max-h-[56px] shrink-0 px-2 bg-dungeon-950/95 border-b border-cyan-500/30 flex items-center justify-between gap-1.5 z-20">
      {/* 左：経過時間＆魔王戦力メーター＆生存数 */}
      <div className="flex items-center gap-1.5 min-w-0">
        <div
          className={`flex flex-col leading-none px-1.5 py-1 rounded-lg border shrink-0 ${
            isDemonDanger
              ? 'border-purple-400/80 bg-purple-950/50 text-purple-200'
              : 'border-cyan-500/40 bg-cyan-950/30 text-cyan-200'
          }`}
        >
          <span className="text-[7.5px] tracking-wider opacity-85 flex items-center gap-1">
            <span className={state.mapPattern === 'HARD' ? 'text-rose-300 font-black' : 'text-emerald-300 font-black'}>
              {state.mapPattern === 'HARD' ? 'H' : 'N'}·Lv.{state.dungeonLevel}/{MAX_DUNGEON_LEVEL}
            </span>
            <span>⏱</span>
          </span>
          <span className="text-xs font-black tabular-nums">
            {state.phase === 'BOSS_BATTLE' ? 'BOSS' : formatElapsedTime(state.elapsedSec)}
          </span>
        </div>

        {/* 魔王の強さ＆見た目進化メーター（時間経過でどんどん強化＆外見も進化！最終形態は暴走加速！） */}
        <div
          className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-lg border min-w-[122px] ${
            isFinalOverdrive
              ? 'bg-red-950/85 border-red-400 shadow-[0_0_12px_rgba(239,68,68,0.65)] animate-pulse'
              : isDemonDanger
              ? 'bg-red-950/55 border-rose-500/80 animate-pulse'
              : 'bg-purple-950/45 border-purple-500/50'
          }`}
          title={
            isAssaulting
              ? '👁️ 時間切れ！魔王ヴァルゴスがマップ上へ降臨し勇者たちを襲撃中！！'
              : isFinalOverdrive
              ? `⚠️ 最終形態【${awakeFormName}】暴走中！${DEMON_LORD_MAX_OVERDRIVE_POWER}%到達で魔王がマップへ直接降臨して襲撃（時間切れ）！`
              : `現在: 第${awakeRoman}形態【${awakeFormName}】— 強くなるほど人間離れした姿へ変化します！`
          }
        >
          <div className="relative w-7 h-7 rounded-md bg-black/70 border border-purple-400/70 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={getDemonLordSpriteUrl(state.demonLordAwakening)}
              alt={`魔王形態${awakeRoman}`}
              className="w-7 h-7 object-contain drop-shadow-[0_0_6px_rgba(192,38,211,0.9)]"
            />
          </div>
          <div className="flex flex-col justify-center flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1 text-[8.5px] leading-none font-black">
              <span className={isFinalOverdrive ? 'text-red-300' : 'text-purple-200'}>
                {isAssaulting ? '👁️襲撃中!' : isFinalOverdrive ? '👁️暴走V' : `😈魔王${awakeRoman}`}
              </span>
              <span
                className={
                  isFinalOverdrive
                    ? 'text-red-200 tabular-nums'
                    : isDemonDanger
                    ? 'text-rose-300 tabular-nums'
                    : 'text-amber-300 tabular-nums'
                }
              >
                {demonPower >= DEMON_LORD_MAX_OVERDRIVE_POWER
                  ? 'MAX!!'
                  : isFinalOverdrive && !isAssaulting
                  ? `${demonPower}%`
                  : `${demonPower}%`}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-0.5 border border-purple-500/40">
              <div
                className={`h-full transition-all duration-300 ${
                  demonPower >= 220
                    ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-400'
                    : 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-rose-400'
                }`}
                style={{ width: `${demonBarPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[8px] text-slate-300 leading-none mt-0.5 tabular-nums">
              <span>
                <span className={aliveCount < totalCount ? 'text-red-400' : 'text-emerald-400'}>❤️</span>
                {aliveCount}/{totalCount}
              </span>
              <span className="text-amber-300">
                ⚔️{state.heroes.reduce((a, h) => a + h.equips.length, 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 右：BGMボタン・デバッグスイッチ＆100×100 超ミニマップボタン */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleMute}
          className={`px-1.5 py-1 rounded text-[9px] font-bold border transition ${
            !bgmMuted
              ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
              : 'bg-dungeon-800/80 border-slate-700 text-slate-500'
          }`}
          title="BGM・効果音 ON/OFF"
        >
          {bgmMuted ? '🔇' : '🔊'}
        </button>

        {showDebugToggle && state.debugMode && onDebugTriggerOverdrive && (
          <button
            type="button"
            onClick={onDebugTriggerOverdrive}
            className="px-1.5 py-1 rounded text-[8.5px] font-bold border bg-rose-700/80 border-rose-300 text-white shadow"
            title="デバッグ用：魔王戦力を臨界直前(992%)へ引き上げてマップ降臨襲撃をテスト"
          >
            👁️臨界
          </button>
        )}

        {showDebugToggle && (
          <button
            type="button"
            onClick={onToggleDebug}
            className={`px-1.5 py-1 rounded text-[8.5px] font-bold border transition ${
              state.debugMode
                ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.45)]'
                : 'bg-dungeon-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            DBG:{state.debugMode ? 'ON' : 'OFF'}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenMap}
          className="relative p-0.5 rounded-lg bg-dungeon-900 border border-cyan-400/70 shadow-[0_0_10px_rgba(34,211,238,0.28)] hover:border-cyan-300 active:scale-95 transition"
          title="100×100 全体迷路マップを開く"
        >
          <canvas
            ref={miniCanvasRef}
            width={40}
            height={40}
            className="w-[38px] h-[38px] rounded block"
          />
          <span className="absolute -bottom-1 -right-1 text-[7px] leading-none bg-cyan-500 text-slate-950 font-black px-1 rounded">
            {state.maze.width}²
          </span>
        </button>
      </div>
    </header>
  );
};

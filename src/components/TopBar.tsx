import React, { useEffect, useRef } from 'react';
import { tileIdx } from '../game/mapGenerator';
import {
  GameState,
  SEEN_VISITED,
  TILE_FLOOR,
  TILE_HIDDEN_PASSAGE,
  TILE_SUSPICIOUS_WALL,
  TILE_WALL,
} from '../game/types';

interface TopBarProps {
  state: GameState;
  bgmMuted: boolean;
  onToggleMute: () => void;
  onOpenMap: () => void;
  onToggleDebug: () => void;
}

function formatRemainTime(elapsed: number, limit: number): string {
  const remain = Math.max(0, Math.ceil(limit - elapsed));
  const m = Math.floor(remain / 60);
  const s = remain % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  bgmMuted,
  onToggleMute,
  onOpenMap,
  onToggleDebug,
}) => {
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  const aliveCount = state.heroes.filter((h) => h.hp > 0).length;
  const totalCount = state.heroes.length;
  const remainSec = Math.max(0, state.timeLimitSec - state.elapsedSec);
  const isLate = state.stage === 'LATE' || remainSec <= 90;

  const stageLabel =
    state.phase === 'BOSS_BATTLE'
      ? '決戦'
      : state.stage === 'EARLY'
      ? '序盤'
      : state.stage === 'MID'
      ? '中盤'
      : '終盤';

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
      {/* 左：残り時間＆マッピング進捗＆生存数 */}
      <div className="flex items-center gap-2">
        <div
          className={`flex flex-col leading-none px-2 py-1 rounded-lg border ${
            isLate
              ? 'border-red-500/70 bg-red-950/40 text-red-300 animate-pulse'
              : 'border-cyan-500/40 bg-cyan-950/30 text-cyan-200'
          }`}
        >
          <span className="text-[8px] tracking-wider opacity-80 flex items-center gap-1">
            <span className="text-amber-300 font-black">Lv.{state.dungeonLevel}</span>
            <span>⏱{stageLabel}</span>
          </span>
          <span className="text-sm font-black tabular-nums">
            {state.phase === 'BOSS_BATTLE'
              ? 'BOSS'
              : formatRemainTime(state.elapsedSec, state.timeLimitSec)}
          </span>
        </div>

        <div className="flex flex-col text-[9.5px] leading-tight text-slate-300">
          <div className="flex items-center gap-1.5">
            <span title="発見した壁数">
              🧱<strong className="tabular-nums text-cyan-200">{state.maze.mappedWallsCount}</strong>
            </span>
            <span className="text-amber-300 font-bold" title="パーティ総武装アイテム数">
              ⚔️{state.heroes.reduce((a, h) => a + h.equips.length, 0)}
            </span>
            {state.ancientBlessingStacks > 0 && (
              <span className="text-cyan-300 font-bold" title="隠し通路開通">
                🚪{state.ancientBlessingStacks}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span>
              <span className={aliveCount < totalCount ? 'text-red-400' : 'text-emerald-400'}>
                ❤️
              </span>
              <strong className="tabular-nums">
                {aliveCount}/{totalCount}
              </strong>
            </span>
            {state.rescueCount > 0 && (
              <span className="text-amber-300 text-[9px]">救{state.rescueCount}</span>
            )}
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
            100²
          </span>
        </button>
      </div>
    </header>
  );
};

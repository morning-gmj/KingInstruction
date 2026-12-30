import React, { useEffect, useRef } from 'react';
import { isPositionInAnyHeroSight } from '../game/engine';
import { posKey, tileIdx } from '../game/mapGenerator';
import {
  GameState,
  GridPos,
  SEEN_VISITED,
  TILE_FLOOR,
  TILE_HIDDEN_PASSAGE,
  TILE_SUSPICIOUS_WALL,
  TILE_WALL,
} from '../game/types';

interface MapOverlayModalProps {
  state: GameState;
  onClose: () => void;
  onTapCell: (pos: GridPos) => void;
  onChangeAssignMode: (mode: 'NEAREST' | 'SELECTED') => void;
}

export const MapOverlayModal: React.FC<MapOverlayModalProps> = ({
  state,
  onClose,
  onTapCell,
  onChangeAssignMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectedHero = state.heroes.find((h) => h.id === state.selectedHeroId);

  // 100×100 全体迷路マップを美しく Canvas 描画
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { maze } = state;
    const sizePx = canvas.width; // 360px
    const cellPx = sizePx / maze.width; // 3.6px / tile

    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, sizePx, sizePx);

    // 1. 発見した壁・床・怪しい壁・隠し通路を描画
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const idx = tileIdx(x, y, maze.width);
        const s = maze.seen[idx];
        const t = maze.tiles[idx];
        const spotted = maze.suspiciousSpotted[idx] === 1;
        const scanned = maze.scanUntil[idx] > state.elapsedSec;
        if (s === 0 && !state.debugMode) continue;

        if (t === TILE_WALL || t === TILE_SUSPICIOUS_WALL) {
          if (t === TILE_SUSPICIOUS_WALL && (spotted || scanned || state.debugMode)) {
            ctx.fillStyle = '#facc15'; // 光る怪しい壁
          } else {
            ctx.fillStyle = s > 0 ? '#64748b' : 'rgba(71, 85, 105, 0.35)'; // 発見した壁
          }
        } else if (t === TILE_HIDDEN_PASSAGE) {
          ctx.fillStyle = '#22d3ee'; // 開通した隠し通路
        } else if (t === TILE_FLOOR) {
          ctx.fillStyle =
            s === SEEN_VISITED ? '#233048' : s > 0 ? '#141c2c' : 'rgba(20, 28, 44, 0.45)';
        }
        ctx.fillRect(x * cellPx, y * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));

        // 重要イベントのマーカー（宝箱・魔王玉座）
        const ev = maze.events[posKey(x, y)];
        if (ev && (s > 0 || state.debugMode)) {
          if (ev.type === 'DEMON_LORD' && (s === SEEN_VISITED || state.debugMode)) {
            ctx.fillStyle = '#c084fc';
            ctx.fillRect(x * cellPx - 3, y * cellPx - 3, 9, 9);
          } else if (ev.type === 'TREASURE' && !ev.cleared) {
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(x * cellPx, y * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));
          }
        }
      }
    }

    // 1.5. 視界に入っている徘徊敵（またはデバッグON時）を赤/紫ドットで描画
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      if (!state.debugMode && !isPositionInAnyHeroSight(state, enemy.position)) continue;
      ctx.fillStyle = enemy.isRareLoot
        ? '#facc15'
        : enemy.isCalamity
        ? '#f43f5e'
        : enemy.tier >= 4
        ? '#e879f9'
        : enemy.isStrong
        ? '#ef4444'
        : '#f97316';
      ctx.beginPath();
      ctx.arc(
        enemy.position.x * cellPx + cellPx / 2,
        enemy.position.y * cellPx + cellPx / 2,
        enemy.isStrong ? 3.5 : 2.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // 2. スタート地点マーク
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      state.startPos.x * cellPx - 3,
      state.startPos.y * cellPx - 3,
      7,
      7
    );

    // 2.5. 全員集合地点マーク
    if (state.rallyActive && state.rallyTargetPos) {
      ctx.beginPath();
      ctx.arc(
        state.rallyTargetPos.x * cellPx + cellPx / 2,
        state.rallyTargetPos.y * cellPx + cellPx / 2,
        6,
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 3. 勇者たちの予定導線（未探索の霧を突き抜ける最短導線も表示！）
    for (const h of state.heroes) {
      if (h.hp <= 0 || h.path.length === 0) continue;
      if (h.command !== 'MOVE_TO_CELL' && h.aiState !== 'ASSISTING') continue;
      ctx.beginPath();
      ctx.moveTo(h.position.x * cellPx + cellPx / 2, h.position.y * cellPx + cellPx / 2);
      h.path.forEach((p) => {
        ctx.lineTo(p.x * cellPx + cellPx / 2, p.y * cellPx + cellPx / 2);
      });
      ctx.strokeStyle = h.aiState === 'ASSISTING' ? '#ef4444' : '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. 各勇者の現在位置・選択枠・SOS点滅・名前ラベル
    for (const h of state.heroes) {
      if (h.hp <= 0) continue;
      const hx = h.position.x * cellPx + cellPx / 2;
      const hy = h.position.y * cellPx + cellPx / 2;
      const isSelected = h.id === state.selectedHeroId;

      ctx.beginPath();
      ctx.arc(hx, hy, isSelected ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = h.isSos ? '#ef4444' : h.accentColor;
      ctx.fill();
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.font = 'bold 9px sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(h.name, hx, hy - 7);
    }
  }, [state]);

  const handleCanvasTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * state.maze.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * state.maze.height);
    onTapCell({ x, y });
  };

  return (
    <div
      className="absolute inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[392px] bg-dungeon-900 border border-cyan-400/60 rounded-2xl p-3 shadow-[0_0_32px_rgba(34,211,238,0.28)] flex flex-col gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-cyan-200 flex items-center gap-1.5">
              <span>🗺️</span>
              <span>魔王城 大迷宮マップ ({state.maze.width}×{state.maze.height})</span>
            </h2>
            <p className="text-[10px] text-slate-400">
              中央エントランスから360°探索／現在 魔王戦力 {Math.round(state.demonLordPower)}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-dungeon-800 border border-slate-600 text-slate-300 text-xs font-bold hover:bg-slate-700"
          >
            ✕
          </button>
        </div>

        {/* 派遣モード切替 */}
        <div className="flex items-center justify-between gap-1 text-[10px]">
          <div className="flex items-center gap-1">
            <span className="text-slate-400">派遣:</span>
            <button
              type="button"
              onClick={() => onChangeAssignMode('NEAREST')}
              className={`px-2 py-0.5 rounded-full font-bold border transition ${
                state.mapAssignMode === 'NEAREST'
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : 'bg-dungeon-800 border-slate-700 text-slate-400'
              }`}
            >
              最寄り勇者
            </button>
            <button
              type="button"
              onClick={() => onChangeAssignMode('SELECTED')}
              className={`px-2 py-0.5 rounded-full font-bold border transition ${
                state.mapAssignMode === 'SELECTED'
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-dungeon-800 border-slate-700 text-slate-400'
              }`}
            >
              カメラ中({selectedHero?.name ?? ''})
            </button>
          </div>
          <span className="text-[9px] text-slate-400 tabular-nums">
            壁{state.maze.mappedWallsCount} / 床{state.maze.visitedCount}
          </span>
        </div>

        {/* 全員集合先選択モード案内 */}
        {state.rallySelecting && (
          <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/25 border-2 border-amber-400 text-[10px] font-black text-amber-100 text-center animate-pulse">
            📣 全員集合先を選択中：マップ上の任意の場所をタップして全員を招集！
          </div>
        )}

        {/* 羅針盤ヒント */}
        {state.compassHint && (
          <div className="px-2.5 py-1 rounded-lg bg-amber-950/55 border border-amber-500/50 text-[10px] text-amber-200 flex items-center gap-1.5">
            <span>🧭</span>
            <span>
              ({state.compassHint.fromPos.x},{state.compassHint.fromPos.y})から
              <strong className="text-amber-300">【{state.compassHint.directionText}】</strong>
              に魔王の気配！
            </span>
          </div>
        )}

        {/* 100x100 全体マップ Canvas */}
        <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-slate-700 bg-black">
          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            onClick={handleCanvasTap}
            className="w-full h-full cursor-crosshair block"
          />
        </div>

        {/* 凡例 */}
        <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] text-slate-400 pt-1 border-t border-slate-800">
          <span>⬜発見した壁</span>
          <span className="text-yellow-300">🟨怪しい壁</span>
          <span className="text-cyan-300">🟦隠し通路</span>
          <span className="text-red-400">🟥強敵/SOS</span>
          {state.debugMode && <span className="text-purple-300 font-bold">🟪魔王玉座</span>}
        </div>
      </div>
    </div>
  );
};

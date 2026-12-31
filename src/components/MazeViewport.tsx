import React, { useEffect, useRef, useState } from 'react';
import {
  BG_ASSETS,
  getDemonLordSpriteUrl,
  getEnemySpriteUrl,
  getItemSpriteUrl,
  resolveHeroActionPose,
} from '../game/assets';
import { isPositionInAnyHeroSight } from '../game/engine';
import { findAdjacentSuspiciousWalls, getDirectionLabel, posKey, tileIdx } from '../game/mapGenerator';
import {
  EQUIP_META,
  GameState,
  GridPos,
  HERO_STATE_LABELS,
  Hero,
  ITEM_META,
  RARITY_META,
  SEEN_MAPPED,
  SEEN_VISITED,
  TILE_FLOOR,
  TILE_HIDDEN_PASSAGE,
  TILE_SUSPICIOUS_WALL,
  TILE_WALL,
} from '../game/types';
import { AttackVfxBurst } from './AttackVfx';
import { HeroSprite } from './HeroSprite';

interface MazeViewportProps {
  state: GameState;
  followSignal: number;
  onSelectHero: (heroId: string) => void;
  onTapWorldTile: (pos: GridPos) => void;
  onInspectCommand: () => void;
  onCancelRally: () => void;
}

const TILE_PX = 28; // 1タイルの表示サイズ（壁の質感と迷路感がしっかり見える大きさ）

function getMiniStateTag(hero: Hero, inCombat: boolean): { icon: string; text: string; color: string } {
  if (hero.hp <= 0) return { icon: '💀', text: '離脱', color: 'bg-slate-800 text-slate-400' };
  if (hero.isSos) return { icon: '🆘', text: 'SOS!', color: 'bg-red-600 text-white animate-pulse' };
  if (hero.aiState === 'ASSISTING') return { icon: '🏃', text: '援護急行', color: 'bg-amber-500 text-slate-950' };
  if (hero.aiState === 'TRAPPED') return { icon: '⛓️', text: '罠', color: 'bg-red-700 text-red-100' };
  if (inCombat || hero.aiState === 'COMBAT') return { icon: '⚔️', text: '戦闘', color: 'bg-orange-600 text-white' };
  if (hero.aiState === 'RESTING') return { icon: '⛺', text: '休憩中', color: 'bg-emerald-600 text-white' };
  if (hero.aiState === 'FLEEING') return { icon: '💨', text: '離脱', color: 'bg-amber-700 text-amber-100' };
  if (hero.aiState === 'INSPECTING') return { icon: '🔍', text: '精査', color: 'bg-cyan-600 text-white' };
  if (hero.aiState === 'REGROUPING') return { icon: '🚩', text: hero.isRallied ? '集合中' : '移動', color: 'bg-emerald-600 text-white' };
  if (hero.aiState === 'LOW_MENTAL_STALL') return { icon: '💧', text: '弱気', color: 'bg-indigo-700 text-indigo-100' };
  return { icon: '🚶', text: '探索', color: 'bg-slate-800/90 text-cyan-200' };
}

export const MazeViewport: React.FC<MazeViewportProps> = ({
  state,
  followSignal,
  onSelectHero,
  onTapWorldTile,
  onInspectCommand,
  onCancelRally,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [viewSize, setViewSize] = useState({ w: 396, h: 460 });
  const [hideCombatModal, setHideCombatModal] = useState(false);
  // スワイプ後はキャラを追跡しない自由固定カメラ（キャラタップ時のみ追従復帰！）
  const [followMode, setFollowMode] = useState(true);
  const [freeCam, setFreeCam] = useState<{ x: number; y: number }>({
    x: state.startPos.x,
    y: state.startPos.y,
  });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origCamX: number;
    origCamY: number;
    movedPx: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origCamX: state.startPos.x,
    origCamY: state.startPos.y,
    movedPx: 0,
  });

  const selectedHero =
    state.heroes.find((h) => h.id === state.selectedHeroId) ?? state.heroes[0];

  // キャラクターを明示的にタップしたとき（followSignal増加時）だけ追跡モードへ復帰！
  // キャラクターがいない空きマップをタップしてもカメラは動かさない！
  const prevFollowSignalRef = useRef(followSignal);
  useEffect(() => {
    setHideCombatModal(false);
    if (followSignal !== prevFollowSignalRef.current) {
      prevFollowSignalRef.current = followSignal;
      setFollowMode(true);
    }
  }, [followSignal]);

  // ビューポート寸法監視
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setViewSize({ w: Math.round(r.width), h: Math.round(r.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // カメラ中心ワールド座標：魔王襲撃中は魔王＆標的の中間へ自動フォーカス、通常時はfollowModeに従う！
  const heroWorldX = selectedHero.moveTarget
    ? selectedHero.position.x +
      (selectedHero.moveTarget.x - selectedHero.position.x) * selectedHero.moveProgress
    : selectedHero.position.x;
  const heroWorldY = selectedHero.moveTarget
    ? selectedHero.position.y +
      (selectedHero.moveTarget.y - selectedHero.position.y) * selectedHero.moveProgress
    : selectedHero.position.y;
  const assault = state.demonLordAssault?.active ? state.demonLordAssault : null;
  const assaultTargetHero = assault
    ? state.heroes.find((h) => h.id === assault.targetHeroId && h.hp > 0) ?? selectedHero
    : null;
  const camWorldX =
    assault && assaultTargetHero
      ? (assault.position.x + assaultTargetHero.position.x) / 2
      : followMode
      ? heroWorldX
      : Math.max(0, Math.min(state.maze.width - 1, freeCam.x));
  const camWorldY =
    assault && assaultTargetHero
      ? (assault.position.y + assaultTargetHero.position.y) / 2
      : followMode
      ? heroWorldY
      : Math.max(0, Math.min(state.maze.height - 1, freeCam.y));
  const isPanned = !followMode && !assault;

  const worldToScreen = (wx: number, wy: number) => ({
    sx: viewSize.w / 2 + (wx - camWorldX) * TILE_PX,
    sy: viewSize.h / 2 + (wy - camWorldY) * TILE_PX,
  });

  // 100×100 迷路のカメラ追従 Canvas レンダリング
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(viewSize.w * dpr));
    canvas.height = Math.max(1, Math.floor(viewSize.h * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewSize.w, viewSize.h);

    const { maze } = state;
    const halfCols = Math.ceil(viewSize.w / (2 * TILE_PX)) + 2;
    const halfRows = Math.ceil(viewSize.h / (2 * TILE_PX)) + 2;
    const minX = Math.max(0, Math.floor(camWorldX) - halfCols);
    const maxX = Math.min(maze.width - 1, Math.floor(camWorldX) + halfCols);
    const minY = Math.max(0, Math.floor(camWorldY) - halfRows);
    const maxY = Math.min(maze.height - 1, Math.floor(camWorldY) + halfRows);

    const pulse = 0.55 + 0.45 * Math.sin(state.elapsedSec * 5.2);

    // 1. タイル（霧・床・発見した石壁・怪しい壁・隠し通路）を描画
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = tileIdx(x, y, maze.width);
        const seenState = maze.seen[idx];
        const tile = maze.tiles[idx];
        const spotted = maze.suspiciousSpotted[idx] === 1;
        const scanned = maze.scanUntil[idx] > state.elapsedSec;
        const isVisible = seenState > 0 || state.debugMode;

        const sx = Math.floor(viewSize.w / 2 + (x - camWorldX) * TILE_PX - TILE_PX / 2);
        const sy = Math.floor(viewSize.h / 2 + (y - camWorldY) * TILE_PX - TILE_PX / 2);

        if (!isVisible) {
          // 未発見エリア（濃い霧）
          ctx.fillStyle = 'rgba(7, 9, 15, 0.86)';
          ctx.fillRect(sx, sy, TILE_PX + 0.5, TILE_PX + 0.5);
          continue;
        }

        if (tile === TILE_WALL || tile === TILE_SUSPICIOUS_WALL) {
          const showSuspicious =
            tile === TILE_SUSPICIOUS_WALL && (spotted || scanned || state.debugMode);

          // 立体感のある石壁ブロックをマップに描く！
          ctx.fillStyle = showSuspicious
            ? `rgba(120, 72, 22, ${0.92})`
            : seenState > 0
            ? '#2a3142'
            : 'rgba(35, 42, 58, 0.55)';
          ctx.fillRect(sx, sy, TILE_PX, TILE_PX);

          // 壁の上面ベベル＆レンガ目地ライン
          ctx.fillStyle = showSuspicious ? 'rgba(251, 191, 36, 0.45)' : 'rgba(148, 163, 184, 0.22)';
          ctx.fillRect(sx, sy, TILE_PX, 4);
          ctx.fillStyle = 'rgba(5, 7, 12, 0.55)';
          ctx.fillRect(sx, sy + TILE_PX - 4, TILE_PX, 4);

          ctx.strokeStyle = showSuspicious
            ? `rgba(250, 204, 21, ${0.55 + pulse * 0.45})`
            : 'rgba(15, 23, 42, 0.8)';
          ctx.lineWidth = showSuspicious ? 1.8 : 1;
          ctx.strokeRect(sx + 0.5, sy + 0.5, TILE_PX - 1, TILE_PX - 1);

          // 石レンガの横目地
          ctx.beginPath();
          ctx.moveTo(sx + 2, sy + TILE_PX * 0.5);
          ctx.lineTo(sx + TILE_PX - 2, sy + TILE_PX * 0.5);
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();

          if (showSuspicious) {
            // 怪しい壁のヒビ割れ＆光る「？」サイン
            ctx.beginPath();
            ctx.moveTo(sx + 6, sy + 6);
            ctx.lineTo(sx + 13, sy + 14);
            ctx.lineTo(sx + 10, sy + 21);
            ctx.lineTo(sx + 20, sy + 24);
            ctx.strokeStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.35})`;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', sx + TILE_PX / 2, sy + TILE_PX / 2);
          }
        } else if (tile === TILE_HIDDEN_PASSAGE) {
          // 開通した隠し通路（神秘的に光る床）
          ctx.fillStyle = 'rgba(20, 68, 82, 0.85)';
          ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx + 1, sy + 1, TILE_PX - 2, TILE_PX - 2);
        } else if (tile === TILE_FLOOR) {
          // 通路・部屋の床
          ctx.fillStyle =
            seenState === SEEN_VISITED
              ? 'rgba(30, 36, 52, 0.72)'
              : seenState === SEEN_MAPPED
              ? 'rgba(19, 23, 35, 0.78)'
              : 'rgba(17, 20, 30, 0.45)';
          ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(sx + 0.5, sy + 0.5, TILE_PX - 1, TILE_PX - 1);
        }

        // スキャン枠
        if (scanned) {
          ctx.strokeStyle = `rgba(245, 158, 11, ${0.4 + pulse * 0.4})`;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx + 1, sy + 1, TILE_PX - 2, TILE_PX - 2);
        }

        // 2. 静的イベント（宝箱・罠・魔王玉座）を描画（敵は移動エンティティとして専用グラフィックで描画）
        const ev = maze.events[posKey(x, y)];
        if (ev) {
          let glyph = '';
          if (ev.type === 'START') glyph = '';
          else if (ev.type === 'DEMON_LORD') {
            if (seenState === SEEN_VISITED || state.debugMode) {
              ctx.fillStyle = `rgba(147, 51, 234, ${0.35 + pulse * 0.25})`;
              ctx.fillRect(sx, sy, TILE_PX, TILE_PX);
              glyph = '😈';
            }
          } else if (ev.type === 'TREASURE' && !ev.cleared) {
            glyph = '🎁';
          } else if (ev.type === 'TRAP' && !ev.trapDisarmed) {
            if (state.debugMode || scanned || ev.inspected) {
              glyph =
                ev.trapKind === 'TELEPORT'
                  ? '🌀'
                  : ev.trapKind === 'POISON'
                  ? '☠️'
                  : ev.trapKind === 'WIND'
                  ? '💨'
                  : '⚠️';
            }
          }

          if (glyph) {
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(glyph, sx + TILE_PX / 2, sy + TILE_PX / 2 + 1);
          }
        }
      }
    }

    // 3. 各勇者の予定移動ルート（未探索の霧を突き抜ける最短導線＆目的地ピン）を描画
    for (const h of state.heroes) {
      if (h.hp <= 0) continue;
      if (h.path.length === 0 && !h.moveTarget) continue;
      const isHighlight =
        h.id === state.selectedHeroId ||
        h.aiState === 'ASSISTING' ||
        h.command === 'MOVE_TO_CELL';
      if (!isHighlight && !state.debugMode) continue;

      const pts: GridPos[] = [
        {
          x: h.moveTarget
            ? h.position.x + (h.moveTarget.x - h.position.x) * h.moveProgress
            : h.position.x,
          y: h.moveTarget
            ? h.position.y + (h.moveTarget.y - h.position.y) * h.moveProgress
            : h.position.y,
        },
      ];
      if (h.moveTarget) pts.push(h.moveTarget);
      pts.push(...h.path.slice(0, 32));

      ctx.beginPath();
      pts.forEach((p, i) => {
        const sx = viewSize.w / 2 + (p.x - camWorldX) * TILE_PX;
        const sy = viewSize.h / 2 + (p.y - camWorldY) * TILE_PX;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.strokeStyle =
        h.aiState === 'ASSISTING'
          ? 'rgba(239, 68, 68, 0.9)'
          : h.command === 'MOVE_TO_CELL'
          ? 'rgba(34, 211, 238, 0.92)'
          : h.accentColor;
      ctx.lineWidth = h.aiState === 'ASSISTING' || h.command === 'MOVE_TO_CELL' ? 2.6 : 1.8;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 移動目的地ピン
      if (h.command === 'MOVE_TO_CELL' && h.targetCell) {
        const gx = viewSize.w / 2 + (h.targetCell.x - camWorldX) * TILE_PX;
        const gy = viewSize.h / 2 + (h.targetCell.y - camWorldY) * TILE_PX;
        ctx.beginPath();
        ctx.arc(gx, gy, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // 4. 全員集合の指定地点ビーコン（マップ上の任意位置へ招集したとき黄金リングを表示！）
    if (state.rallyActive && state.rallyTargetPos) {
      const rx = viewSize.w / 2 + (state.rallyTargetPos.x - camWorldX) * TILE_PX;
      const ry = viewSize.h / 2 + (state.rallyTargetPos.y - camWorldY) * TILE_PX;
      ctx.beginPath();
      ctx.arc(rx, ry, 11 + pulse * 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚩', rx, ry);
    }

    ctx.restore();
  }, [state, camWorldX, camWorldY, viewSize]);

  // スワイプ＆マウスドラッグで自由固定カメラへ移行 ＋ 短タップでの移動・全員集合先指定
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origCamX: camWorldX,
      origCamY: camWorldY,
      movedPx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.hypot(dx, dy));
    if (dragRef.current.movedPx >= 6) {
      const nextX = Math.max(
        0,
        Math.min(state.maze.width - 1, dragRef.current.origCamX - dx / TILE_PX)
      );
      const nextY = Math.max(
        0,
        Math.min(state.maze.height - 1, dragRef.current.origCamY - dy / TILE_PX)
      );
      setFollowMode(false);
      setFreeCam({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const wasTap = dragRef.current.movedPx < 8;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (wasTap) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const wx = Math.round(camWorldX + (clickX - viewSize.w / 2) / TILE_PX);
      const wy = Math.round(camWorldY + (clickY - viewSize.h / 2) / TILE_PX);
      onTapWorldTile({ x: wx, y: wy });
    }
  };

  const compassActive = state.compassActiveUntil > state.elapsedSec;
  const compassRemain = Math.max(0, Math.ceil(state.compassActiveUntil - state.elapsedSec));
  const compassAngleDeg =
    (Math.atan2(
      state.demonLordPos.y - selectedHero.position.y,
      state.demonLordPos.x - selectedHero.position.x
    ) *
      180) /
      Math.PI +
    90;
  const compassDist =
    Math.abs(state.demonLordPos.x - selectedHero.position.x) +
    Math.abs(state.demonLordPos.y - selectedHero.position.y);
  const compassDirLabel = getDirectionLabel(selectedHero.position, state.demonLordPos);

  // 現在選択キャラが参加中の戦闘敵（移動敵対応：距離3以内の進行中戦闘を検出）
  const activeEnemy =
    selectedHero.hp > 0
      ? state.enemies.find(
          (e) =>
            e.hp > 0 &&
            e.inCombat &&
            Math.abs(e.position.x - selectedHero.position.x) +
              Math.abs(e.position.y - selectedHero.position.y) <=
              3
        ) ?? null
      : null;

  const combatFighters = activeEnemy
    ? state.heroes.filter(
        (h) =>
          h.hp > 0 &&
          Math.abs(h.position.x - activeEnemy.position.x) +
            Math.abs(h.position.y - activeEnemy.position.y) <=
            3 &&
          h.trappedUntil <= state.elapsedSec
      )
    : [];
  const isSelectedCombat = selectedHero.hp > 0 && activeEnemy !== null;
  const showCombatOverlay = isSelectedCombat && !hideCombatModal;

  // 視界に入っていて画面内に映る移動敵キャラクター一覧（壁の向こうは一切映さない！）
  const visibleEnemies = state.enemies
    .filter((e) => e.hp > 0)
    .map((enemy) => {
      const ex = enemy.moveTarget
        ? enemy.position.x + (enemy.moveTarget.x - enemy.position.x) * enemy.moveProgress
        : enemy.position.x;
      const ey = enemy.moveTarget
        ? enemy.position.y + (enemy.moveTarget.y - enemy.position.y) * enemy.moveProgress
        : enemy.position.y;
      const { sx, sy } = worldToScreen(ex, ey);
      const inView = sx >= -24 && sx <= viewSize.w + 24 && sy >= -24 && sy <= viewSize.h + 24;
      const inSight = state.debugMode || isPositionInAnyHeroSight(state, enemy.position);
      return { enemy, sx, sy, show: inView && inSight };
    })
    .filter((item) => item.show);

  // 近くに発見済みの怪しい壁があるか（ワンタップ「調べる」ガイド用）
  const nearbySuspicious = findAdjacentSuspiciousWalls(state.maze, selectedHero.position, 2).filter(
    (p) =>
      state.maze.suspiciousSpotted[tileIdx(p.x, p.y, state.maze.width)] === 1 ||
      state.debugMode
  );

  // 背景（通常石室 or 瘴気）
  const bgUrl = selectedHero.omenLevel >= 1 ? BG_ASSETS.miasma : BG_ASSETS.corridor;

  // 画面内のキャラと画面外のキャラを分類
  const visibleHeroes: Array<{ hero: Hero; sx: number; sy: number }> = [];
  const offscreenHeroes: Array<{ hero: Hero; edgeX: number; edgeY: number; dist: number }> = [];

  for (const h of state.heroes) {
    const rx = h.moveTarget
      ? h.position.x + (h.moveTarget.x - h.position.x) * h.moveProgress
      : h.position.x;
    const ry = h.moveTarget
      ? h.position.y + (h.moveTarget.y - h.position.y) * h.moveProgress
      : h.position.y;
    const { sx, sy } = worldToScreen(rx, ry);
    const inView = sx >= 16 && sx <= viewSize.w - 16 && sy >= 24 && sy <= viewSize.h - 24;
    if (inView) {
      visibleHeroes.push({ hero: h, sx, sy });
    } else if (h.hp > 0) {
      // 画面端へ投影して方向インジケーター表示
      const dx = sx - viewSize.w / 2;
      const dy = sy - viewSize.h / 2;
      const padX = viewSize.w / 2 - 26;
      const padY = viewSize.h / 2 - 34;
      const scale = Math.min(
        Math.abs(dx) > 0.01 ? padX / Math.abs(dx) : 999,
        Math.abs(dy) > 0.01 ? padY / Math.abs(dy) : 999
      );
      offscreenHeroes.push({
        hero: h,
        edgeX: viewSize.w / 2 + dx * scale,
        edgeY: viewSize.h / 2 + dy * scale,
        dist: Math.round(Math.hypot(rx - camWorldX, ry - camWorldY)),
      });
    }
  }

  // スタート地点「魔王城の入口（大城門）」専用グラフィックの画面位置計算
  const startScreen = worldToScreen(state.startPos.x, state.startPos.y + 1.2);
  const showEntranceGraphic =
    startScreen.sx >= -120 &&
    startScreen.sx <= viewSize.w + 120 &&
    startScreen.sy >= -120 &&
    startScreen.sy <= viewSize.h + 120;

  return (
    <section
      ref={wrapRef}
      className={`relative flex-1 min-h-0 mx-1.5 my-1 rounded-2xl overflow-hidden border transition-all ${
        assault
          ? 'border-rose-500 shadow-[0_0_32px_rgba(244,63,94,0.85)] animate-shake'
          : selectedHero.isSos
          ? 'border-red-500 animate-sosFlash'
          : selectedHero.omenLevel === 2
          ? 'border-purple-500 shadow-[0_0_24px_rgba(168,85,247,0.5)]'
          : 'border-cyan-500/45 shadow-[0_0_18px_rgba(34,211,238,0.16)]'
      } bg-dungeon-950`}
    >
      {/* 描かれたダンジョン背景（迷路床の奥にうっすら見える立体感） */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-45 pointer-events-none transition-all duration-700"
        style={{ backgroundImage: `url(${bgUrl})` }}
      />

      {/* 160×160 スワイプ＆ドラッグ対応 迷路 Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* スタート地点専用：魔王城の入口（大城門）グラフィック */}
      {showEntranceGraphic && (
        <div
          style={{
            left: `${startScreen.sx}px`,
            top: `${startScreen.sy}px`,
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute pointer-events-none z-[15]"
        >
          <img
            src={BG_ASSETS.entrance}
            alt="魔王城の入口"
            draggable={false}
            className="w-[126px] h-[106px] object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.9)] opacity-95"
          />
        </div>
      )}

      {/* 瘴気ビネット演出 */}
      {selectedHero.omenLevel >= 1 && (
        <div
          className={`absolute inset-0 pointer-events-none z-10 ${
            selectedHero.omenLevel === 2 ? 'animate-heartbeat' : ''
          }`}
          style={{
            background:
              selectedHero.omenLevel === 2
                ? 'radial-gradient(circle at center, transparent 35%, rgba(126,34,206,0.5) 82%, rgba(220,38,38,0.42) 100%)'
                : 'radial-gradient(circle at center, transparent 54%, rgba(168,85,247,0.32) 100%)',
          }}
        />
      )}

      {/* === 視界内に入った移動敵キャラクターを専用グラフィックでマップ上にリアルタイム表示！ === */}
      <div className="absolute inset-0 pointer-events-none z-[18]">
        {visibleEnemies.map(({ enemy, sx, sy }) => {
          const isDisguisedMimic =
            enemy.isMimic && !enemy.encountered && !enemy.exposedWeakness && !state.debugMode;
          const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));

          return (
            <div
              key={enemy.id}
              style={{
                left: `${sx}px`,
                top: `${sy}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute flex flex-col items-center"
            >
              {isDisguisedMimic ? (
                <span className="text-lg drop-shadow-[0_2px_4px_black]">🎁</span>
              ) : (
                <>
                  <div className="relative flex items-center justify-center">
                    <span
                      className={`absolute -bottom-0.5 w-8 h-2.5 rounded-full blur-[2px] ${
                        enemy.isRareLoot
                          ? 'bg-amber-300/90 animate-pulse'
                          : enemy.isCalamity
                          ? 'bg-rose-500/95 animate-pulse'
                          : enemy.tier >= 4
                          ? 'bg-purple-500/80'
                          : enemy.isStrong
                          ? 'bg-red-500/75'
                          : 'bg-orange-500/55'
                      }`}
                    />
                    <img
                      src={getEnemySpriteUrl(enemy.spriteId)}
                      alt={enemy.name}
                      className={`${
                        enemy.isCalamity
                          ? 'w-14 h-14'
                          : enemy.tier >= 4
                          ? 'w-12 h-12'
                          : enemy.isStrong || enemy.isRareLoot
                          ? 'w-11 h-11'
                          : 'w-9 h-9'
                      } object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.95)] ${
                        enemy.inCombat
                          ? 'animate-shake'
                          : enemy.moveTarget
                          ? enemy.pursuitHeroId && (enemy.pursuitUntil ?? 0) > state.elapsedSec
                            ? 'char-run'
                            : 'char-walk'
                          : 'animate-floatSlow'
                      }`}
                    />
                    {enemy.pursuitHeroId && (enemy.pursuitUntil ?? 0) > state.elapsedSec ? (
                      <span className="absolute -top-2 -right-2 text-[7px] px-1 rounded bg-red-600 text-white font-black border border-amber-200 animate-bounce shadow">
                        💢追跡
                      </span>
                    ) : enemy.isRareLoot ? (
                      <span className="absolute -top-1.5 -right-2 text-[7px] px-1 rounded bg-amber-400 text-slate-950 font-black border border-yellow-100 animate-bounce">
                        ✨RARE
                      </span>
                    ) : enemy.isCalamity ? (
                      <span className="absolute -top-1.5 -right-2 text-[7px] px-1 rounded bg-rose-600 text-white font-black border border-rose-200 animate-pulse">
                        ☠️災厄
                      </span>
                    ) : enemy.tier >= 3 ? (
                      <span className="absolute -top-1 -right-1 text-[7px] px-1 rounded bg-purple-700 text-white font-black border border-purple-300">
                        ★{enemy.tier}
                      </span>
                    ) : null}
                  </div>
                  <div className="w-10 h-1 bg-slate-950/90 rounded-full overflow-hidden border border-red-500/70 -mt-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 to-orange-400"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* === 画面内に映っている全キャラクター：キャラ画像＋直下の近接ステータス＋頭上の吹き出しセリフ === */}
      <div className="absolute inset-0 pointer-events-none z-20">
        {visibleHeroes.map(({ hero, sx, sy }) => {
          const isSelected = hero.id === state.selectedHeroId;
          const inCombat = hero.hp > 0 && hero.aiState === 'COMBAT';
          const isWalking =
            hero.hp > 0 &&
            !inCombat &&
            hero.aiState !== 'RESTING' &&
            hero.aiState !== 'INSPECTING' &&
            hero.aiState !== 'TRAPPED' &&
            (hero.moveTarget !== null || hero.path.length > 0);
          const isRunning =
            isWalking &&
            (hero.aiState === 'FLEEING' ||
              hero.aiState === 'ASSISTING' ||
              hero.isRallied ||
              hero.encourageUntil > state.elapsedSec ||
              hero.powerDrinkUntil > state.elapsedSec);
          const pose = resolveHeroActionPose(hero, inCombat, state.elapsedSec);
          const tag = getMiniStateTag(hero, inCombat);
          const hpPct = Math.max(0, Math.round((hero.hp / hero.maxHp) * 100));
          const isLowMental = hero.mental < 35 && hero.hp > 0;
          const showSpeech =
            hero.hp > 0 &&
            (isSelected ||
              hero.isSos ||
              hero.aiState === 'ASSISTING' ||
              state.elapsedSec - hero.lastSpeechAt < 5.5);

          // メッセージ・吹き出しの重要度順 z-index（SOS最前面 > 選択中 > 戦闘/援護 > 瘴気/弱気 > 通常）
          const heroZIndex = hero.isSos
            ? 38
            : isSelected
            ? 34
            : inCombat || hero.aiState === 'ASSISTING'
            ? 30
            : hero.omenLevel >= 1 || isLowMental
            ? 26
            : 22;

          return (
            <div
              key={hero.id}
              style={{
                left: `${sx}px`,
                top: `${sy}px`,
                transform: 'translate(-50%, -50%)',
                zIndex: heroZIndex,
              }}
              className="absolute flex flex-col items-center"
            >
              {/* 頭上の吹き出しセリフ（省略せず複数行で全文表示・キャラ位置をずらさず上方へ自動展開！） */}
              {showSpeech && hero.lastSpeech && (
                <div
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2.5 py-1 rounded-xl border text-[9.5px] leading-snug shadow-lg backdrop-blur-sm w-max max-w-[196px] ${
                    hero.isSos
                      ? 'bg-red-950/95 border-red-400 text-red-50 font-bold'
                      : hero.aiState === 'ASSISTING'
                      ? 'bg-amber-950/95 border-amber-400 text-amber-100 font-bold'
                      : isLowMental
                      ? 'bg-indigo-950/90 border-indigo-400 text-indigo-100 italic'
                      : hero.omenLevel >= 1
                      ? 'bg-purple-950/90 border-purple-400 text-purple-100'
                      : 'bg-slate-950/90 border-cyan-400/70 text-slate-100'
                  }`}
                >
                  <p className="whitespace-normal break-words">{hero.lastSpeech}</p>
                  {/* 吹き出しの尻尾 */}
                  <span
                    className={`absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border-r border-b ${
                      hero.isSos
                        ? 'bg-red-950 border-red-400'
                        : hero.aiState === 'ASSISTING'
                        ? 'bg-amber-950 border-amber-400'
                        : isLowMental
                        ? 'bg-indigo-950 border-indigo-400'
                        : 'bg-slate-950 border-cyan-400/70'
                    }`}
                  />
                </div>
              )}

              {/* キャラクターアクション画像（タップでカメラ切替） */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHero(hero.id);
                }}
                className="pointer-events-auto relative flex items-center justify-center group"
              >
                {/* 足元オーラリング */}
                <span
                  className={`absolute -bottom-0.5 w-9 h-3 rounded-full blur-[2px] ${
                    isSelected ? 'opacity-90' : 'opacity-45'
                  }`}
                  style={{ backgroundColor: hero.isSos ? '#ef4444' : hero.accentColor }}
                />
                <HeroSprite
                  jobId={hero.jobId}
                  pose={pose}
                  facing={hero.facing}
                  alt={hero.name}
                  dead={hero.hp <= 0}
                  walking={isWalking}
                  running={isRunning}
                  className={`relative drop-shadow-[0_4px_6px_rgba(0,0,0,0.95)] transition-transform ${
                    isSelected ? 'w-12 h-12 scale-105' : 'w-10 h-10'
                  }`}
                />
                {isLowMental && (
                  <span className="absolute -top-1 -right-1 text-xs animate-bounce">💧</span>
                )}
                {hero.encourageUntil > state.elapsedSec && hero.hp > 0 && (
                  <span className="absolute -top-2.5 -left-2 px-1 py-0.2 rounded-full bg-amber-400/95 border border-yellow-200 text-slate-950 text-[7px] font-black shadow-[0_0_10px_rgba(251,191,36,0.9)] animate-pulse whitespace-nowrap">
                    🔥UP {Math.ceil(hero.encourageUntil - state.elapsedSec)}s
                  </span>
                )}
                {hero.aiState === 'RESTING' && hero.hp > 0 && (
                  <span className="absolute -top-2 right-0 text-xs font-black text-emerald-300 animate-bounce drop-shadow">
                    ⛺+HP
                  </span>
                )}
                {hero.levelUpAt > 0 &&
                  state.elapsedSec - hero.levelUpAt < 2.6 &&
                  hero.hp > 0 && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[8.5px] font-black shadow-[0_0_12px_rgba(250,204,21,0.9)] animate-bounce whitespace-nowrap">
                      ⬆️Lv.{hero.level} UP!
                    </span>
                  )}
                {hero.poisonTicks > 0 && hero.hp > 0 && (
                  <span className="absolute -bottom-1 -right-1.5 px-1 rounded-full bg-purple-700/95 border border-purple-300 text-[7.5px] font-black text-purple-100 animate-pulse">
                    ☠️毒
                  </span>
                )}
                {hero.reviveCharges > 0 && hero.hp > 0 && (
                  <span
                    className="absolute -bottom-1 -left-1.5 text-[9px] drop-shadow"
                    title="不死鳥の護符（自動復活）"
                  >
                    🔥
                  </span>
                )}
              </button>

              {/* キャラ直下の近接ステータスプレート（距離ゼロ！） */}
              <div
                className={`mt-0.5 px-1.5 py-0.5 rounded-lg bg-black/82 border backdrop-blur-xs shadow-md min-w-[92px] ${
                  hero.isSos
                    ? 'border-red-400'
                    : hero.encourageUntil > state.elapsedSec
                    ? 'border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                    : hero.poisonTicks > 0
                    ? 'border-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.5)]'
                    : isSelected
                    ? 'border-cyan-400/90'
                    : 'border-slate-700/90'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[8.5px] leading-none">
                  <div className="flex items-center gap-0.5 min-w-0">
                    {hero.squadId && (
                      <span className="px-1 py-0.2 rounded bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 text-[7px] font-black shrink-0">
                        {hero.squadId}班
                      </span>
                    )}
                    <span
                      className={`px-1 py-0.2 rounded text-[6.5px] font-black shrink-0 leading-tight ${RARITY_META[hero.rarity].badgeClass}`}
                    >
                      {hero.rarity}
                    </span>
                    <span className="font-black text-white truncate max-w-[38px]">
                      {hero.name}
                    </span>
                    <span className="text-[7px] font-black text-amber-300 shrink-0 tabular-nums">
                      Lv{hero.level}
                    </span>
                  </div>
                  <span className={`px-1 py-0.5 rounded text-[7.5px] font-black shrink-0 ${tag.color}`}>
                    {tag.icon}
                    {tag.text}
                  </span>
                </div>

                {/* HPバー */}
                <div className="flex items-center gap-1 mt-0.5">
                  <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hpPct <= 30
                          ? 'bg-red-500'
                          : hpPct <= 60
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <span className="text-[7.5px] font-bold text-slate-200 tabular-nums">
                    {hero.hp}
                  </span>
                </div>

                {/* 選択中キャラは MP・アイテム画像・武装・鼓舞強化ステもキャラのすぐ下へ表示 */}
                {isSelected && hero.hp > 0 && (
                  <div className="flex flex-col gap-0.5 mt-0.5">
                    {hero.encourageUntil > state.elapsedSec && (
                      <div className="flex items-center justify-between text-[7px] font-black text-amber-300 leading-none tabular-nums">
                        <span>🔥鼓舞中</span>
                        <span>
                          攻{Math.round(hero.atk * 1.35)} 防{Math.round(hero.def * 1.35)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-1 text-[7.5px] text-sky-300">
                      <span>💧{hero.mp}/{hero.maxMp}</span>
                      <div className="flex items-center gap-0.5">
                        {hero.equips.slice(0, 3).map((eq, i) => (
                          <img
                            key={`eq-${i}`}
                            src={getItemSpriteUrl(EQUIP_META[eq].spriteKey)}
                            alt={EQUIP_META[eq].name}
                            className="w-3.5 h-3.5 object-contain drop-shadow"
                          />
                        ))}
                        {hero.equips.length > 3 && (
                          <span className="text-[7px] text-amber-300 font-black">
                            +{hero.equips.length - 3}
                          </span>
                        )}
                        {hero.items.map((it, i) => (
                          <img
                            key={`it-${i}`}
                            src={getItemSpriteUrl(ITEM_META[it].spriteKey)}
                            alt={ITEM_META[it].name}
                            className="w-3.5 h-3.5 object-contain"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {hero.aiState === 'INSPECTING' && (
                  <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden mt-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-amber-300"
                      style={{ width: `${hero.inspectProgress}%` }}
                    />
                  </div>
                )}

                {state.debugMode && (
                  <div className="text-[7.5px] text-amber-300 flex justify-between mt-0.5 leading-none">
                    <span>🧠{Math.round(hero.mental)}</span>
                    <span>{HERO_STATE_LABELS[hero.aiState]}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* === マップ上の武器・魔法攻撃エフェクトレイヤー（炎・剣・弓・雷・氷・聖光・闇） === */}
      {state.attackEffects.length > 0 && (
        <div className="absolute inset-0 pointer-events-none z-[42] overflow-hidden">
          {state.attackEffects.map((fx) => {
            const fromS = worldToScreen(fx.fromPos.x, fx.fromPos.y);
            const toS = worldToScreen(fx.toPos.x, fx.toPos.y);
            if (
              toS.sx < -60 ||
              toS.sx > viewSize.w + 60 ||
              toS.sy < -60 ||
              toS.sy > viewSize.h + 60
            ) {
              return null;
            }
            const angleDeg =
              (Math.atan2(toS.sy - fromS.sy, toS.sx - fromS.sx) * 180) / Math.PI;
            return (
              <div
                key={fx.id}
                style={{
                  left: `${toS.sx}px`,
                  top: `${toS.sy}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute"
              >
                <AttackVfxBurst
                  kind={fx.kind}
                  size={68}
                  damage={fx.damage}
                  isCrit={fx.isCrit}
                  angleDeg={angleDeg}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* === 魔王【完全臨界】マップ降臨襲撃ビジュアル（時間切れ演出！） === */}
      {assault && assaultTargetHero && (() => {
        const dlScreen = worldToScreen(assault.position.x, assault.position.y);
        const heroScreen = worldToScreen(assaultTargetHero.position.x, assaultTargetHero.position.y);
        return (
          <>
            <div
              className="absolute inset-0 pointer-events-none z-[39] animate-pulse"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(192,38,211,0.12) 25%, rgba(127,29,29,0.55) 85%, rgba(9,9,18,0.82) 100%)',
              }}
            />
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-[40]">
              <line
                x1={dlScreen.sx}
                y1={dlScreen.sy}
                x2={heroScreen.sx}
                y2={heroScreen.sy}
                stroke="#f43f5e"
                strokeWidth="4"
                strokeDasharray="10 6"
                opacity="0.85"
              />
            </svg>
            <div
              style={{
                left: `${dlScreen.sx}px`,
                top: `${dlScreen.sy}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute pointer-events-none z-[44] flex flex-col items-center"
            >
              <span className="mb-1 px-2 py-0.5 rounded-full bg-red-600/95 border border-rose-200 text-white text-[9.5px] font-black tracking-wider shadow-[0_0_16px_rgba(244,63,94,0.95)] whitespace-nowrap animate-bounce">
                👁️ 魔王降臨・直接襲撃!! (TIME UP)
              </span>
              <div className="relative flex items-center justify-center">
                <div className="absolute w-32 h-32 rounded-full bg-fuchsia-600/40 blur-xl animate-ping" />
                <div className="absolute w-28 h-28 rounded-full border-2 border-rose-400/80 animate-pulse" />
                <img
                  src={getDemonLordSpriteUrl(5)}
                  alt="完全臨界・魔王ヴァルゴス"
                  className="relative w-28 h-28 object-contain drop-shadow-[0_0_26px_rgba(244,63,94,0.95)] animate-shake"
                />
              </div>
            </div>
          </>
        );
      })()}

      {/* === 画面外の仲間方向インジケーター（100×100でも全員の位置とSOSを見逃さない！） === */}
      <div className="absolute inset-0 pointer-events-none z-25">
        {offscreenHeroes.map(({ hero, edgeX, edgeY, dist }) => (
          <button
            key={hero.id}
            type="button"
            onClick={() => onSelectHero(hero.id)}
            style={{
              left: `${edgeX}px`,
              top: `${edgeY}px`,
              transform: 'translate(-50%, -50%)',
              borderColor: hero.isSos ? '#ef4444' : hero.accentColor,
            }}
            className={`pointer-events-auto absolute flex items-center gap-0.5 pl-0.5 pr-1.5 py-0.5 rounded-full bg-black/85 border-2 shadow-lg active:scale-95 transition ${
              hero.isSos ? 'animate-sosFlash' : ''
            }`}
            title={`${hero.name}へカメラ移動（距離${dist}）`}
          >
            <HeroSprite jobId={hero.jobId} pose={hero.isSos ? 'pinch' : 'idle'} className="w-5 h-5" />
            <span className="text-[8px] font-black text-white tabular-nums">
              {hero.isSos ? '🆘' : `${dist}歩`}
            </span>
          </button>
        ))}
      </div>

      {/* 上端HUD：カメラ対象座標・全員集合案内・重要度付きグローバルアラート（常に吹き出しより前面 z-55） */}
      <div className="absolute top-1.5 left-2 right-2 z-[55] flex flex-col gap-1 pointer-events-none">
        <div className="flex items-center justify-between gap-1">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/75 border border-cyan-500/50 text-[9.5px] backdrop-blur-xs">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                followMode ? 'bg-red-500 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="font-black text-cyan-200">
              {followMode ? `${selectedHero.name}追跡中` : '🗺️ 自由視点'}
            </span>
            <span className="text-slate-400 tabular-nums">
              [{Math.round(camWorldX)},{Math.round(camWorldY)}]
            </span>
          </div>

          <div
            className={`pointer-events-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[8.5px] font-black backdrop-blur-xs ${
              state.bossAssessment.tier === 'ADVANTAGE'
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200 shadow-[0_0_8px_rgba(52,211,153,0.4)]'
                : state.bossAssessment.tier === 'EVEN'
                ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200'
                : state.bossAssessment.tier === 'RISKY'
                ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                : 'bg-rose-950/90 border-rose-500 text-rose-200'
            }`}
            title={state.bossAssessment.shortHint}
          >
            <span>
              {state.bossAssessment.tier === 'ADVANTAGE'
                ? '👑'
                : state.bossAssessment.tier === 'EVEN'
                ? '⚖️'
                : state.bossAssessment.tier === 'RISKY'
                ? '⚠️'
                : '😰'}
            </span>
            <span>対魔王:{state.bossAssessment.label}</span>
            {state.debugMode && (
              <span className="text-[8px] opacity-85 tabular-nums">
                ({state.bossAssessment.ratio}x)
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1">
            {isPanned && (
              <button
                type="button"
                onClick={() => setFollowMode(true)}
                className="px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[9px] font-black shadow"
              >
                🎯 {selectedHero.name}を追跡
              </button>
            )}
            {(state.rallyActive || state.rallySelecting) && (
              <button
                type="button"
                onClick={onCancelRally}
                className="px-2 py-0.5 rounded-full bg-rose-600/95 border border-rose-300 text-white text-[9px] font-black shadow animate-pulse"
              >
                ✖ {state.rallySelecting ? '招集キャンセル' : '全員集合解除'}
              </button>
            )}
            {isSelectedCombat && (
              <button
                type="button"
                onClick={() => setHideCombatModal((v) => !v)}
                className="px-2 py-0.5 rounded-full bg-orange-600/90 border border-orange-300 text-white text-[9px] font-black shadow"
              >
                {hideCombatModal ? '⚔️戦闘画面' : '🗺迷路を見る'}
              </button>
            )}
            {nearbySuspicious.length > 0 && !isSelectedCombat && selectedHero.aiState !== 'INSPECTING' && (
              <button
                type="button"
                onClick={onInspectCommand}
                className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black shadow animate-bounce"
              >
                🔍 怪しい壁を調べる!
              </button>
            )}
          </div>
        </div>

        {state.rallySelecting ? (
          <div className="px-2.5 py-1.5 rounded-xl text-[10px] font-black text-center backdrop-blur-md border-2 border-amber-300 bg-amber-950/95 text-amber-100 shadow-lg animate-pulse">
            📣 全員集合先を選択：マップ上の任意の場所をタップ！（再押下で{selectedHero.name}の元へ即集合）
          </div>
        ) : (
          state.globalAlert && (
            <div
              className={`px-2.5 py-1 rounded-xl text-[10px] font-bold text-center backdrop-blur-md border shadow-lg ${
                state.globalAlert.tone === 'SOS'
                  ? 'bg-red-950/95 border-red-400 text-red-100'
                  : state.globalAlert.tone === 'OMEN'
                  ? 'bg-purple-950/95 border-purple-400 text-purple-100'
                  : state.globalAlert.tone === 'GOLD'
                  ? 'bg-amber-950/95 border-amber-400 text-amber-100'
                  : 'bg-cyan-950/95 border-cyan-400 text-cyan-100'
              }`}
            >
              {state.globalAlert.text}
            </div>
          )
        )}
      </div>

      {/* === 魔王コンパスHUD（メッセージやバナーと絶対に重ならない専用位置＆最前面 z-85！） === */}
      {compassActive && (
        <div
          className={`absolute right-2.5 z-[85] pointer-events-none flex flex-col items-center p-1.5 rounded-2xl bg-slate-950/92 border-2 border-amber-400/90 shadow-[0_0_24px_rgba(250,204,21,0.55)] backdrop-blur-md transition-all duration-200 ${
            showCombatOverlay
              ? 'bottom-[156px]'
              : state.demonLordEventBanner
              ? 'bottom-[84px]'
              : 'bottom-2.5'
          }`}
        >
          <div className="relative w-14 h-14 rounded-full bg-gradient-to-b from-indigo-950 to-slate-950 border-2 border-amber-300/80 flex items-center justify-center">
            <span className="absolute top-0.5 text-[7px] font-black text-amber-200">N</span>
            <span className="absolute bottom-0.5 text-[7px] font-bold text-slate-400">S</span>
            <span className="absolute left-1 text-[7px] font-bold text-slate-400">W</span>
            <span className="absolute right-1 text-[7px] font-bold text-slate-400">E</span>
            {/* 魔王の方角へリアルタイム回転する針！ */}
            <div
              className="w-10 h-10 flex items-center justify-center transition-transform duration-200"
              style={{ transform: `rotate(${compassAngleDeg}deg)` }}
            >
              <svg viewBox="0 0 32 32" className="w-9 h-9">
                <polygon points="16,2 20,16 16,13 12,16" fill="#f43f5e" stroke="#fef08a" strokeWidth="1" />
                <polygon points="16,30 20,16 16,19 12,16" fill="#64748b" />
                <circle cx="16" cy="16" r="2.8" fill="#fef08a" />
              </svg>
            </div>
          </div>
          <div className="text-[8.5px] font-black text-amber-300 mt-0.5 leading-none">
            😈 {compassDirLabel}
          </div>
          <div className="text-[7.5px] font-bold text-cyan-200 tabular-nums leading-tight">
            {compassDist <= 14 ? '目前!!' : compassDist <= 34 ? '接近中' : '遠方'} · {compassRemain}s
          </div>
        </div>
      )}

      {/* === 魔王の時間経過成長イベント・警告バナー（進化する魔王肖像付き！重要度最優先 z-70） === */}
      {state.demonLordEventBanner && (
        <div
          key={state.demonLordEventBanner.id}
          className="absolute bottom-2 inset-x-2.5 z-[70] rounded-2xl border-2 border-fuchsia-400 bg-gradient-to-r from-purple-950/95 via-rose-950/95 to-slate-950/95 p-2 shadow-[0_0_32px_rgba(192,38,211,0.75)] pointer-events-none flex items-center gap-2.5"
        >
          <div className="relative w-14 h-14 rounded-xl bg-black/70 border border-fuchsia-400/80 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_0_16px_rgba(192,38,211,0.7)]">
            <img
              src={getDemonLordSpriteUrl(state.demonLordAwakening)}
              alt="魔王進化形態"
              className="w-14 h-14 object-contain animate-floatSlow"
            />
            <span className="absolute bottom-0 inset-x-0 bg-fuchsia-900/90 text-[7.5px] font-black text-amber-200 text-center leading-tight">
              形態{['I', 'II', 'III', 'IV', 'V'][Math.min(4, Math.max(0, state.demonLordAwakening - 1))]}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-black text-fuchsia-200 truncate">
                {state.demonLordEventBanner.title}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black tabular-nums shrink-0">
                魔王 +{state.demonLordEventBanner.powerGain}%
              </span>
            </div>
            <p className="text-[9.5px] text-purple-100 mt-0.5 leading-snug">
              {state.demonLordEventBanner.desc}
            </p>
          </div>
        </div>
      )}

      {/* === 派手なアイテム＆武装パワーアップ獲得演出バナー（遭遇カットインが無いとき優先表示 z-60） === */}
      {state.itemGetBanner && !state.encounterBanner && (
        <div
          key={state.itemGetBanner.id}
          onClick={() => onSelectHero(state.itemGetBanner!.heroId)}
          className={`absolute top-14 inset-x-3 z-[60] rounded-2xl border-2 p-2.5 backdrop-blur-md shadow-[0_0_32px_rgba(245,158,11,0.65)] cursor-pointer transition animate-bounce ${
            state.itemGetBanner.rarity === 'EPIC'
              ? 'bg-gradient-to-r from-amber-950/95 via-yellow-900/95 to-purple-950/95 border-yellow-300'
              : state.itemGetBanner.isEquip
              ? 'bg-gradient-to-r from-amber-950/95 via-amber-900/95 to-cyan-950/95 border-amber-400'
              : 'bg-gradient-to-r from-slate-950/95 via-cyan-950/95 to-slate-950/95 border-cyan-400'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="relative w-14 h-14 rounded-xl bg-black/55 border-2 border-amber-300/80 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(250,204,21,0.6)]">
              <img
                src={getItemSpriteUrl(state.itemGetBanner.itemSpriteKey)}
                alt={state.itemGetBanner.itemName}
                className="w-12 h-12 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]"
              />
              <span className="absolute -top-1.5 -right-1.5 text-xs">✨</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black tracking-wider">
                  {state.itemGetBanner.isEquip ? '⚔️ 武装パワーアップ!!' : '🎁 ITEM GET!!'}
                </span>
                <span className="text-[10px] font-bold text-amber-200 truncate">
                  {state.itemGetBanner.heroName}
                </span>
              </div>
              <div className="text-sm font-black text-white truncate mt-0.5 drop-shadow">
                {state.itemGetBanner.itemName}
              </div>
              <div className="text-[10.5px] font-black text-yellow-300 mt-0.5">
                {state.itemGetBanner.powerUpText}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === 敵遭遇の一大イベント・カットイン演出（最前面 z-68） === */}
      {state.encounterBanner && (
        <div
          key={state.encounterBanner.id}
          onClick={() => onSelectHero(state.encounterBanner!.heroId)}
          className={`absolute inset-x-2 top-1/2 -translate-y-1/2 z-[68] rounded-2xl overflow-hidden border-2 cursor-pointer shadow-[0_0_36px_rgba(239,68,68,0.7)] ${
            state.encounterBanner.enemyTier >= 4
              ? 'border-purple-400 bg-gradient-to-r from-purple-950/95 via-red-950/95 to-black/95'
              : 'border-red-500 bg-gradient-to-r from-red-950/95 via-black/95 to-red-950/95'
          }`}
        >
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black tracking-widest animate-pulse">
                  {state.encounterBanner.isAmbush ? '⚠️ AMBUSH!! 不意打ち' : '⚔️ ENCOUNTER!! 魔物遭遇'}
                </span>
                <span className="text-[9px] font-black text-amber-300">
                  {'★'.repeat(state.encounterBanner.enemyTier)}
                  {state.encounterBanner.enemyTier >= 4 ? ' 魔王親衛隊!' : ''}
                </span>
              </div>
              <div className="text-base font-black text-white mt-1 truncate drop-shadow">
                {state.encounterBanner.enemyName}
              </div>
              <div className="flex items-center gap-2 text-[10px] text-red-200 font-bold mt-0.5">
                <span>HP {state.encounterBanner.enemyHp}</span>
                <span>ATK {state.encounterBanner.enemyAtk}</span>
                <span className="text-cyan-300">vs {state.encounterBanner.heroName}</span>
              </div>
              <div className="text-[9px] text-amber-200/90 mt-1">
                タップして戦闘現場へカメラ切替！
              </div>
            </div>

            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <img
                src={getEnemySpriteUrl(state.encounterBanner.enemySpriteId)}
                alt={state.encounterBanner.enemyName}
                className="w-20 h-20 object-contain drop-shadow-[0_0_14px_rgba(239,68,68,0.85)] animate-shake"
              />
            </div>
          </div>
        </div>
      )}

      {/* === 戦闘注視中のライブ戦闘ステージ（複数人共闘対応 z-45） === */}
      {showCombatOverlay && activeEnemy && (
        <div className="absolute inset-x-2 bottom-2 z-[45] rounded-2xl overflow-hidden border-2 border-red-500/85 shadow-[0_0_30px_rgba(239,68,68,0.5)]">
          <div
            className="relative bg-cover bg-center p-2.5"
            style={{ backgroundImage: `url(${BG_ASSETS.combat})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/85" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              {/* 勇者側（複数人共闘対応！） */}
              <div className="flex flex-col items-center w-[48%]">
                {combatFighters.length >= 2 && (
                  <span className="mb-1 px-2 py-0.5 rounded-full bg-cyan-500/30 border border-cyan-300 text-cyan-100 text-[9px] font-black">
                    🤝 {combatFighters.length}人で共闘中!! (+10%)
                  </span>
                )}
                <div className="flex flex-wrap items-end justify-center gap-1">
                  {combatFighters.map((fighter) => {
                    const isHit =
                      fighter.lastCombatVisual &&
                      state.elapsedSec - fighter.lastCombatVisual.at < 0.6 &&
                      fighter.lastCombatVisual.actor === 'ENEMY';
                    const fHpPct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
                    return (
                      <div key={fighter.id} className="relative flex flex-col items-center">
                        <HeroSprite
                          jobId={fighter.jobId}
                          pose={resolveHeroActionPose(fighter, true, state.elapsedSec)}
                          className={`${
                            combatFighters.length >= 3
                              ? 'w-12 h-12'
                              : combatFighters.length === 2
                              ? 'w-14 h-14'
                              : 'w-[72px] h-[72px]'
                          } drop-shadow-[0_4px_10px_black] ${
                            isHit ? 'animate-hitFlash' : 'animate-floatSlow'
                          }`}
                        />
                        {isHit && fighter.lastCombatVisual && (
                          <div
                            key={`${fighter.id}-${fighter.lastCombatVisual.at}`}
                            className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                          >
                            <AttackVfxBurst
                              kind={fighter.lastCombatVisual.vfxKind ?? 'STRIKE'}
                              size={74}
                              damage={fighter.lastCombatVisual.amount}
                              angleDeg={180}
                            />
                          </div>
                        )}
                        <span className="text-[8.5px] font-black text-cyan-200 bg-black/75 px-1.5 rounded-full">
                          {fighter.name}
                        </span>
                        <div className="w-12 h-1 bg-slate-950 rounded-full overflow-hidden mt-0.5">
                          <div
                            className={`h-full ${
                              fHpPct <= 30 ? 'bg-red-500' : 'bg-emerald-400'
                            }`}
                            style={{ width: `${fHpPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selectedHero.lastCombatVisual &&
                  state.elapsedSec - selectedHero.lastCombatVisual.at < 1.3 &&
                  selectedHero.lastCombatVisual.actor === 'ENEMY' && (
                    <span className="text-[10.5px] font-black text-red-400 mt-0.5">
                      -{selectedHero.lastCombatVisual.amount} {selectedHero.lastCombatVisual.label}
                    </span>
                  )}
              </div>

              <div className="flex flex-col items-center shrink-0">
                <span className="text-xs font-black text-red-400 animate-pulse">⚔️ VS</span>
                <span className="text-[8.5px] px-1.5 py-0.5 mt-1 rounded bg-black/70 border border-amber-400/60 text-amber-300 font-black">
                  {'★'.repeat(activeEnemy.tier)}
                </span>
              </div>

              {/* 敵モンスター側（専用グラフィック＋武器・魔法ごとの被弾エフェクト！） */}
              <div className="flex flex-col items-center w-[42%]">
                <div className="relative">
                  {(() => {
                    const recentHitFighter = combatFighters.find(
                      (f) =>
                        f.lastCombatVisual &&
                        state.elapsedSec - f.lastCombatVisual.at < 0.65 &&
                        (f.lastCombatVisual.actor === 'HERO' ||
                          f.lastCombatVisual.actor === 'SKILL') &&
                        f.lastCombatVisual.amount > 0
                    );
                    return (
                      <>
                        <img
                          src={getEnemySpriteUrl(activeEnemy.spriteId)}
                          alt={activeEnemy.name}
                          className={`w-20 h-20 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] ${
                            recentHitFighter ? 'animate-hitFlash' : 'animate-floatSlow'
                          }`}
                        />
                        {recentHitFighter && recentHitFighter.lastCombatVisual && (
                          <div
                            key={`${recentHitFighter.id}-${recentHitFighter.lastCombatVisual.at}`}
                            className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                          >
                            <AttackVfxBurst
                              kind={recentHitFighter.lastCombatVisual.vfxKind ?? 'SLASH'}
                              size={92}
                              damage={recentHitFighter.lastCombatVisual.amount}
                              isCrit={recentHitFighter.lastCombatVisual.actor === 'SKILL'}
                            />
                          </div>
                        )}
                      </>
                    );
                  })()}
                  {activeEnemy.tier >= 3 && (
                    <span className="absolute -top-1 -right-2 px-1.5 py-0.5 rounded bg-purple-700 border border-purple-300 text-white text-[8px] font-black shadow">
                      {activeEnemy.tier >= 4 ? '親衛隊' : '強敵'}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-black text-red-100 mt-0.5 truncate max-w-full">
                  {activeEnemy.name}
                </span>
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-red-400/70 mt-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-red-600 to-orange-400 transition-all"
                    style={{
                      width: `${Math.max(0, Math.round((activeEnemy.hp / activeEnemy.maxHp) * 100))}%`,
                    }}
                  />
                </div>
                <span className="text-[9px] font-bold text-red-200 tabular-nums">
                  HP {activeEnemy.hp}/{activeEnemy.maxHp} (ATK {activeEnemy.atk})
                </span>
                {selectedHero.lastCombatVisual &&
                  state.elapsedSec - selectedHero.lastCombatVisual.at < 1.3 &&
                  (selectedHero.lastCombatVisual.actor === 'HERO' ||
                    selectedHero.lastCombatVisual.actor === 'SKILL') && (
                    <span className="text-[11px] font-black text-amber-300">
                      -{selectedHero.lastCombatVisual.amount} {selectedHero.lastCombatVisual.label}
                    </span>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

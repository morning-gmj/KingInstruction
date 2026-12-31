import React from 'react';
import {
  BG_ASSETS,
  getDemonLordSpriteUrl,
  getItemSpriteUrl,
  resolveHeroActionPose,
} from '../game/assets';
import { DEMON_LORD_FORM_NAMES, EQUIP_META, GameState } from '../game/types';
import { AttackVfxBurst } from './AttackVfx';
import { HeroSprite } from './HeroSprite';

interface BossBattleViewProps {
  state: GameState;
  bgmMuted: boolean;
  showDebugToggle?: boolean;
  onToggleMute: () => void;
  onToggleDebug: () => void;
}

/**
 * 魔王戦：完全オート最終決戦（王様の介入・指示は不可。これまでの探索・武装の集大成を見届ける！）
 */
export const BossBattleView: React.FC<BossBattleViewProps> = ({
  state,
  bgmMuted,
  showDebugToggle = false,
  onToggleMute,
  onToggleDebug,
}) => {
  const boss = state.bossBattle;
  if (!boss) return null;

  const bossHpPct = Math.max(0, Math.round((boss.bossHp / boss.bossMaxHp) * 100));
  const survivors = state.heroes.filter((h) => h.hp > 0);
  const discoverer = state.heroes.find((h) => h.id === boss.discoveredByHeroId);
  const latestEvent = boss.visualEvents[0];
  const showBossHitVfx =
    latestEvent &&
    !latestEvent.isBoss &&
    !latestEvent.isHeal &&
    latestEvent.damage > 0 &&
    state.elapsedSec - latestEvent.at < 0.72;
  const showBossAttackVfx =
    latestEvent &&
    latestEvent.isBoss &&
    latestEvent.damage > 0 &&
    state.elapsedSec - latestEvent.at < 0.75;
  const visualForm = Math.min(5, Math.max(1, state.demonLordAwakening + (boss.bossPhase - 1)));
  const visualFormRoman = ['I', 'II', 'III', 'IV', 'V'][visualForm - 1];
  const visualFormName = DEMON_LORD_FORM_NAMES[visualForm - 1];

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden bg-dungeon-950">
      {/* 魔王の玉座 背景画像 */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-60 pointer-events-none"
        style={{ backgroundImage: `url(${BG_ASSETS.throne})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-purple-950/65 via-black/45 to-dungeon-950/95 pointer-events-none" />

      {/* ヘッダー */}
      <div className="relative z-10 px-3 py-2 bg-black/70 border-b border-purple-500/50 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-0.5 rounded bg-purple-600 text-white text-[10px] font-black animate-pulse">
            AUTO FINAL BATTLE
          </span>
          <span className="text-xs font-black text-purple-100">
            Phase {boss.bossPhase}/3
          </span>
          <span
            className={`text-[9.5px] px-1.5 py-0.5 rounded border font-bold ${
              boss.totalEquipsCount < 4
                ? 'bg-red-950/80 border-red-400 text-red-200'
                : 'bg-amber-500/25 border-amber-400 text-amber-200'
            }`}
          >
            ⚔️総武装:{boss.totalEquipsCount}
            {boss.totalEquipsCount < 4 ? ' (武装不足!)' : ''}
          </span>
          {boss.ancientBlessingStacks > 0 && (
            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-cyan-500/25 border border-cyan-400 text-cyan-200 font-bold">
              🚪加護+{boss.ancientBlessingStacks}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className="text-[9px] px-1.5 py-0.5 rounded bg-dungeon-800 border border-slate-700 text-cyan-200"
          >
            {bgmMuted ? '🔇' : '🔊'}
          </button>
          {showDebugToggle && (
            <button
              type="button"
              onClick={onToggleDebug}
              className="text-[9px] px-1.5 py-0.5 rounded bg-dungeon-800 border border-slate-700 text-slate-300"
            >
              DBG:{state.debugMode ? 'ON' : 'OFF'}
            </button>
          )}
        </div>
      </div>

      {/* 覚醒段階＆フェーズに応じて見た目が進化する魔王ビジュアル＆HPバー */}
      <div className="relative z-10 px-4 pt-2 pb-2 text-center shrink-0">
        <div className="relative inline-block">
          <div className="absolute inset-0 bg-purple-600/30 rounded-full blur-2xl animate-pulse" />
          <img
            src={getDemonLordSpriteUrl(visualForm)}
            alt={boss.bossName}
            className={`relative w-44 h-44 object-contain mx-auto drop-shadow-[0_0_32px_rgba(192,38,211,0.95)] transition-all duration-300 ${
              showBossHitVfx ? 'animate-hitFlash scale-95' : 'animate-floatSlow'
            }`}
          />
          {showBossHitVfx && latestEvent && (
            <div
              key={latestEvent.id}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
            >
              <AttackVfxBurst
                kind={latestEvent.vfxKind ?? 'SLASH'}
                size={134}
                damage={latestEvent.damage}
                isCrit={latestEvent.isCrit}
              />
            </div>
          )}
          {showBossAttackVfx && latestEvent && (
            <div
              key={latestEvent.id}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
            >
              <AttackVfxBurst
                kind={latestEvent.vfxKind ?? 'DARK'}
                size={152}
                damage={latestEvent.damage}
                isCrit
              />
            </div>
          )}
          <span className="absolute top-1 -right-10 px-1.5 py-0.5 rounded bg-fuchsia-700 border border-fuchsia-300 text-white text-[8.5px] font-black shadow whitespace-nowrap">
            第{visualFormRoman}形態·{visualFormName.split('・')[0]}
          </span>
          {boss.timedOut && (
            <span className="absolute top-7 -right-8 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black shadow animate-pulse">
              時間切れ降臨
            </span>
          )}
        </div>

        <h2 className="text-lg font-black text-purple-100 drop-shadow">
          {boss.bossName}
        </h2>

        <div className="mt-1.5 w-full h-3.5 bg-slate-950 rounded-full overflow-hidden border border-purple-400/80 shadow-[0_0_18px_rgba(168,85,247,0.45)]">
          <div
            className="h-full bg-gradient-to-r from-purple-600 via-fuchsia-500 to-rose-500 transition-all duration-200"
            style={{ width: `${bossHpPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-purple-200 mt-0.5 font-bold tabular-nums">
          <span>
            HP {boss.bossHp} / {boss.bossMaxHp}
          </span>
          <span>
            生存 {survivors.length}/{state.heroes.length}
          </span>
        </div>

        {boss.chargeWarning && (
          <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-red-950/90 border border-red-400 text-red-200 text-[11px] font-black animate-pulse">
            {boss.chargeWarning}
          </div>
        )}
      </div>

      {/* 完全オート観戦モード案内バー（王様の指示なし） */}
      <div className="relative z-10 mx-3 mb-1.5 px-3 py-1 rounded-xl bg-amber-950/55 border border-amber-500/45 text-[10px] text-amber-200 font-bold flex items-center justify-between">
        <span>👑 王様は玉座から決戦を見守るのみ（完全オート進行）</span>
        {discoverer && (
          <span className="text-[9px] text-cyan-200 shrink-0">発見: {discoverer.name}</span>
        )}
      </div>

      {/* バトル実況ログ */}
      <div className="relative z-10 mx-3 flex-1 min-h-0 rounded-xl bg-black/65 backdrop-blur-sm border border-purple-500/35 p-2 overflow-y-auto thin-scroll flex flex-col gap-1">
        {boss.visualEvents.map((ev) => (
          <div
            key={ev.id}
            className={`px-2 py-1 rounded-lg text-[11px] flex items-center justify-between gap-2 border ${
              ev.isBoss
                ? 'bg-red-950/55 border-red-500/40 text-red-100'
                : ev.isHeal
                ? 'bg-emerald-950/55 border-emerald-500/40 text-emerald-100'
                : ev.isCrit
                ? 'bg-amber-950/55 border-amber-400/50 text-amber-100 font-bold'
                : 'bg-slate-900/75 border-slate-700/60 text-slate-200'
            }`}
          >
            <span className="whitespace-normal break-words leading-snug flex-1 min-w-0">
              {ev.actorEmoji} {ev.text}
            </span>
            {ev.damage > 0 && (
              <span className="font-black tabular-nums shrink-0">
                {ev.isHeal ? `+${ev.damage}` : `-${ev.damage}`}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* 勇者6人の完全オート戦闘ステータスカード（操作不可・観戦用） */}
      <div className="relative z-10 px-3 py-2.5 grid grid-cols-3 gap-1.5 shrink-0">
        {state.heroes.map((h) => {
          const dead = h.hp <= 0;
          const hpPct = Math.max(0, Math.round((h.hp / h.maxHp) * 100));
          const pose = resolveHeroActionPose(h, true, state.elapsedSec);

          return (
            <div
              key={h.id}
              className={`p-1.5 rounded-xl border text-left transition ${
                dead
                  ? 'bg-slate-950/80 border-slate-800 opacity-45'
                  : hpPct <= 35
                  ? 'bg-red-950/60 border-red-500 animate-sosFlash'
                  : 'bg-dungeon-900/90 border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px]">
                <HeroSprite jobId={h.jobId} pose={pose} dead={dead} className="w-8 h-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-white truncate">{h.name}</div>
                  <div className="text-[8.5px] text-slate-300 tabular-nums flex items-center justify-between">
                    <span>
                      {h.hp}/{h.maxHp}
                    </span>
                    {h.equips.length > 0 && (
                      <span className="flex items-center gap-0.5">
                        {h.equips.slice(0, 2).map((eq, i) => (
                          <img
                            key={i}
                            src={getItemSpriteUrl(EQUIP_META[eq].spriteKey)}
                            alt={EQUIP_META[eq].name}
                            className="w-3 h-3 object-contain"
                          />
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full transition-all ${
                    hpPct <= 30 ? 'bg-red-500' : hpPct <= 60 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              {state.debugMode && (
                <div className="text-[8px] text-amber-300 mt-0.5 tabular-nums">
                  🧠{Math.round(h.mental)} / ATK{h.atk}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

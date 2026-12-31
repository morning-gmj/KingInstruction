import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BossBattleView } from './components/BossBattleView';
import { BossIntroCutscene } from './components/BossIntroCutscene';
import { CastleGateIntro } from './components/CastleGateIntro';
import { CollectionModal } from './components/CollectionModal';
import { CommandBar } from './components/CommandBar';
import { EndingScreen } from './components/EndingScreen';
import { LineupScreen } from './components/LineupScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { MapOverlayModal } from './components/MapOverlayModal';
import { MazeViewport } from './components/MazeViewport';
import { PartyDock } from './components/PartyDock';
import { PhoneFrame } from './components/PhoneFrame';
import { ResultScreen } from './components/ResultScreen';
import { TopBar } from './components/TopBar';
import {
  applySquadSeparators,
  cancelKingRally,
  castKingEncourage,
  castKingRally,
  castKingRescue,
  createLobbyState,
  detectFormationPreset,
  issueBasicCommand,
  issueMapTapMove,
  presetToSeparators,
  reorderHeroesInState,
  separatorsToSquadIds,
  setPartyFormation,
  startExpedition,
  tickGame,
} from './game/engine';
import {
  buildNextLevelPartyDraft,
  generateRandomPartyDraft,
  pickRandomHeroName,
  recruitSingleRandomHero,
} from './game/jobs';
import {
  loadProgression,
  ProgressionData,
  recordMatchIntoProgression,
  resetDungeonLevelProgress,
} from './game/progression';
import { BgmTrack, soundEngine } from './game/sound';
import {
  FormationMode,
  GameState,
  GridPos,
  HeroCommand,
  MapPattern,
  MAX_DUNGEON_LEVEL,
  PartyMemberDraft,
} from './game/types';

export const App: React.FC = () => {
  const [debugUnlocked] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('debug') === '1' || params.get('debug') === 'true';
    } catch {
      return false;
    }
  });
  const [partyDraft, setPartyDraft] = useState<Array<PartyMemberDraft | null>>(() =>
    generateRandomPartyDraft(true)
  );
  const [preferredFormation, setPreferredFormation] = useState<FormationMode>('SOLO');
  const [squadSeparators, setSquadSeparators] = useState<boolean[]>(() =>
    presetToSeparators('SOLO')
  );
  const [progression, setProgression] = useState<ProgressionData>(() => loadProgression());
  const [selectedLevelByMode, setSelectedLevelByMode] = useState<Record<MapPattern, number>>(() => {
    const p = loadProgression();
    return {
      NORMAL: Math.min(MAX_DUNGEON_LEVEL, p.maxUnlockedLevelByMode.NORMAL),
      HARD: Math.min(MAX_DUNGEON_LEVEL, p.maxUnlockedLevelByMode.HARD),
    };
  });
  const [carryOverNotice, setCarryOverNotice] = useState<{
    carriedCount: number;
    recruitedCount: number;
  } | null>(null);
  /** 魔王城レベルアップ時の解雇可能回数（1回まで制限！） */
  const [dismissRemaining, setDismissRemaining] = useState<number>(0);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [lastMatchUnlock, setLastMatchUnlock] = useState<{
    newUnlockedLevel: boolean;
    newCatalogCount: number;
  } | null>(null);
  const [showGateIntro, setShowGateIntro] = useState(false);
  const [showBossIntro, setShowBossIntro] = useState(false);
  const [followSignal, setFollowSignal] = useState(0);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [gameState, setGameState] = useState<GameState>(() => {
    const prog = loadProgression();
    const initialDraft = generateRandomPartyDraft(true);
    return createLobbyState(
      'NORMAL',
      false,
      initialDraft.map((d) => d.jobId),
      'SOLO',
      prog.maxUnlockedLevelByMode.NORMAL,
      prog,
      initialDraft
    );
  });
  const prevPhaseRef = useRef<GameState['phase']>('LOBBY');

  const currentMapPattern = gameState.mapPattern;
  const selectedDungeonLevel = selectedLevelByMode[currentMapPattern] ?? 1;

  // EXPLORING -> BOSS_BATTLE でカットシーン、RESULT 遷移時にやりこみ図鑑＆難易度別レベル解放を記録！
  useEffect(() => {
    if (prevPhaseRef.current === 'EXPLORING' && gameState.phase === 'BOSS_BATTLE') {
      setShowBossIntro(true);
    }
    if (prevPhaseRef.current !== 'RESULT' && gameState.phase === 'RESULT' && gameState.result) {
      const totalDefeated = gameState.heroes.reduce(
        (acc, h) => acc + h.stats.enemiesDefeated,
        0
      );
      setProgression((prevProg) => {
        const res = recordMatchIntoProgression(prevProg, {
          victory: gameState.result!.victory,
          mapPattern: gameState.mapPattern,
          dungeonLevel: gameState.dungeonLevel,
          clearTimeSec: gameState.result!.clearTimeSec,
          rescueCount: gameState.result!.rescueCount,
          enemiesDefeated: totalDefeated,
          seenEnemies: gameState.seenEnemySprites,
          foundItems: gameState.foundItemKeys,
        });
        setLastMatchUnlock({
          newUnlockedLevel: res.newUnlockedLevel,
          newCatalogCount: res.newCatalogCount,
        });
        return res.next;
      });
    }
    prevPhaseRef.current = gameState.phase;
  }, [
    gameState.phase,
    gameState.result,
    gameState.mapPattern,
    gameState.dungeonLevel,
    gameState.heroes,
    gameState.seenEnemySprites,
    gameState.foundItemKeys,
  ]);

  const lastItemBannerIdRef = useRef<string | null>(null);
  const lastEncounterBannerIdRef = useRef<string | null>(null);
  const prevSosIdsRef = useRef<Set<string>>(new Set());
  const prevTotalHeroLevelRef = useRef<number>(6);
  const prevTotalTrapsRef = useRef<number>(0);

  // ブラウザの自動再生制限を最初の操作で解除してBGMを開始
  useEffect(() => {
    const unlockAudio = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  // フェーズ・戦況に応じたBGMトラックの自動切替
  useEffect(() => {
    let track: BgmTrack = 'LOBBY';
    if (gameState.phase === 'LOBBY' || gameState.phase === 'LINEUP') {
      track = 'LOBBY';
    } else if (gameState.phase === 'EXPLORING') {
      if (showGateIntro) {
        track = 'GATE_INTRO';
      } else {
        const selected = gameState.heroes.find((h) => h.id === gameState.selectedHeroId);
        if (selected && selected.hp > 0 && selected.aiState === 'COMBAT') {
          track = 'COMBAT';
        } else if (gameState.stage === 'LATE') {
          track = 'EXPLORING_LATE';
        } else {
          track = 'EXPLORING';
        }
      }
    } else if (gameState.phase === 'BOSS_BATTLE') {
      track = 'BOSS_BATTLE';
    } else if (gameState.phase === 'ENDING') {
      track = 'VICTORY';
    } else if (gameState.phase === 'RESULT') {
      track = gameState.result?.victory ? 'VICTORY' : 'DEFEAT';
    }
    soundEngine.playBgm(track);
  }, [
    gameState.phase,
    gameState.stage,
    gameState.selectedHeroId,
    gameState.heroes,
    gameState.result,
    showGateIntro,
  ]);

  // アイテム獲得・魔物遭遇・SOS のSE発火
  useEffect(() => {
    if (
      gameState.itemGetBanner &&
      gameState.itemGetBanner.id !== lastItemBannerIdRef.current
    ) {
      lastItemBannerIdRef.current = gameState.itemGetBanner.id;
      soundEngine.playSeItemGet(gameState.itemGetBanner.isEquip);
    }
  }, [gameState.itemGetBanner]);

  useEffect(() => {
    if (
      gameState.encounterBanner &&
      gameState.encounterBanner.id !== lastEncounterBannerIdRef.current
    ) {
      lastEncounterBannerIdRef.current = gameState.encounterBanner.id;
      soundEngine.playSeEncounter(gameState.encounterBanner.isStrong);
    }
  }, [gameState.encounterBanner]);

  useEffect(() => {
    const currentSos = new Set(
      gameState.heroes.filter((h) => h.hp > 0 && h.isSos).map((h) => h.id)
    );
    let hasNew = false;
    currentSos.forEach((id) => {
      if (!prevSosIdsRef.current.has(id)) hasNew = true;
    });
    if (hasNew) soundEngine.playSeSos();
    prevSosIdsRef.current = currentSos;

    const totalLevel = gameState.heroes.reduce((acc, h) => acc + h.level, 0);
    if (gameState.phase === 'EXPLORING' && totalLevel > prevTotalHeroLevelRef.current) {
      soundEngine.playSeLevelUp();
    }
    prevTotalHeroLevelRef.current = totalLevel;

    const totalTraps = gameState.heroes.reduce((acc, h) => acc + h.stats.trapsTriggered, 0);
    if (gameState.phase === 'EXPLORING' && totalTraps > prevTotalTrapsRef.current) {
      soundEngine.playSeTrap();
    }
    prevTotalTrapsRef.current = totalTraps;
  }, [gameState.heroes, gameState.phase]);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setBgmMuted(nextMuted);
  };

  const phoneContainerRef = useRef<HTMLDivElement>(null);
  const lastFrameRef = useRef<number | null>(null);
  const accRef = useRef<number>(0);

  useEffect(() => {
    if (
      showGateIntro ||
      showBossIntro ||
      (gameState.phase !== 'EXPLORING' && gameState.phase !== 'BOSS_BATTLE')
    ) {
      lastFrameRef.current = null;
      accRef.current = 0;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSec = Math.min((now - lastFrameRef.current) / 1000, 0.25);
      lastFrameRef.current = now;
      accRef.current += deltaSec;

      if (accRef.current >= 0.08) {
        const dt = accRef.current;
        accRef.current = 0;
        setGameState((prev) => tickGame(prev, dt));
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [gameState.phase, showGateIntro, showBossIntro]);

  const syncDraftWithSeparators = (
    draft: Array<PartyMemberDraft | null>,
    seps: boolean[]
  ): Array<PartyMemberDraft | null> => {
    const sqIds = separatorsToSquadIds(seps, draft.length);
    return draft.map((m, idx) => (m ? { ...m, squadId: sqIds[idx] ?? null } : null));
  };

  const fillAnyVacantSlots = (
    draft: Array<PartyMemberDraft | null>
  ): PartyMemberDraft[] => {
    const working: Array<PartyMemberDraft | null> = [...draft];
    for (let i = 0; i < working.length; i++) {
      if (!working[i]) {
        working[i] = recruitSingleRandomHero(working, i);
      }
    }
    return working as PartyMemberDraft[];
  };

  const handleChangeMapPattern = (mapPattern: MapPattern) => {
    soundEngine.playSeCommand();
    setGameState((prev) => ({ ...prev, mapPattern }));
  };

  const handleToggleDebug = () => {
    if (!debugUnlocked) return;
    setGameState((prev) => ({ ...prev, debugMode: !prev.debugMode }));
  };

  const handleDebugTriggerOverdrive = () => {
    if (!debugUnlocked) return;
    setGameState((prev) => ({
      ...prev,
      demonLordPower: 9500,
      demonLordAwakening: 5,
    }));
  };

  const handleChangeDungeonLevel = (lv: number) => {
    const clamped = Math.max(1, Math.min(MAX_DUNGEON_LEVEL, lv));
    setSelectedLevelByMode((prev) => ({
      ...prev,
      [currentMapPattern]: clamped,
    }));
  };

  const handleResetDungeonLevel = () => {
    soundEngine.playSeCommand();
    const mode = gameState.mapPattern;
    const nextProg = resetDungeonLevelProgress(progression, mode);
    setProgression(nextProg);
    setSelectedLevelByMode((prev) => ({ ...prev, [mode]: 1 }));
    setCarryOverNotice(null);
    const freshDraft = syncDraftWithSeparators(generateRandomPartyDraft(true), squadSeparators);
    setPartyDraft(freshDraft);
    setShowGateIntro(false);
    setShowBossIntro(false);
    const filled = fillAnyVacantSlots(freshDraft);
    setGameState((prev) =>
      createLobbyState(
        mode,
        prev.debugMode,
        filled.map((d) => d.jobId),
        preferredFormation,
        1,
        nextProg,
        filled,
        squadSeparators
      )
    );
  };

  /** トップ画面＆作戦会議の「再募集」：全メンバー6名を総入れ替え！ */
  const handleRecruitAll = () => {
    soundEngine.unlock();
    soundEngine.playSeLevelUp();
    setCarryOverNotice(null);
    setPartyDraft(syncDraftWithSeparators(generateRandomPartyDraft(true), squadSeparators));
  };

  /** 個別解雇：魔王城レベルアップ時に1回まで制限！該当枠を空き枠にし、ランダム雇用可能にする */
  const handleDismissMember = (slotIndex: number) => {
    if (dismissRemaining <= 0) return;
    soundEngine.playSeCommand();
    setDismissRemaining((n) => Math.max(0, n - 1));
    setPartyDraft((prev) => {
      const next = [...prev];
      next[slotIndex] = null;
      return next;
    });
  };

  /** 解雇した空き枠に新しい勇者をランダム雇用！ */
  const handleHireRandomMember = (slotIndex: number) => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      const next = [...prev];
      const recruited = recruitSingleRandomHero(next, slotIndex);
      const sqIds = separatorsToSquadIds(squadSeparators, next.length);
      next[slotIndex] = { ...recruited, squadId: sqIds[slotIndex] ?? null };
      return next;
    });
  };

  /** 空き枠をすべてランダム雇用！ */
  const handleHireAllVacant = () => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => syncDraftWithSeparators(fillAnyVacantSlots(prev), squadSeparators));
  };

  const handleChangeLineupFormation = (mode: FormationMode) => {
    soundEngine.playSeCommand();
    const nextSeps = presetToSeparators(mode);
    setPreferredFormation(mode);
    setSquadSeparators(nextSeps);
    setPartyDraft((prev) => syncDraftWithSeparators(prev, nextSeps));
  };

  const handleChangeLineupSeparators = (nextSeps: boolean[]) => {
    soundEngine.playSeCommand();
    const normalized = [0, 1, 2, 3, 4].map((i) => Boolean(nextSeps[i]));
    setSquadSeparators(normalized);
    setPreferredFormation(detectFormationPreset(normalized));
    setPartyDraft((prev) => syncDraftWithSeparators(prev, normalized));
  };

  const handleReorderLineupDraft = (fromIdx: number, toIdx: number) => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      if (
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= prev.length ||
        toIdx >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return syncDraftWithSeparators(next, squadSeparators);
    });
  };

  const handleChangeLiveSeparators = (nextSeps: boolean[]) => {
    soundEngine.playSeCommand();
    const normalized = [0, 1, 2, 3, 4].map((i) => Boolean(nextSeps[i]));
    setSquadSeparators(normalized);
    setPreferredFormation(detectFormationPreset(normalized));
    setGameState((prev) => applySquadSeparators(prev, normalized));
  };

  const handleReorderLiveHeroes = (fromIdx: number, toIdx: number) => {
    soundEngine.playSeCommand();
    setGameState((prev) => reorderHeroesInState(prev, fromIdx, toIdx));
  };

  const handleShuffleLineupOrder = () => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return syncDraftWithSeparators(next, squadSeparators);
    });
  };

  const handleRerollLineupNames = () => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      const used = new Set<string>();
      return prev.map((m) => (m ? { ...m, name: pickRandomHeroName(used) } : null));
    });
  };

  const openLineupForLevel = (
    targetLevel: number,
    mode: 'KEEP' | 'CARRY_SURVIVORS' | 'RECRUIT_ALL'
  ) => {
    soundEngine.unlock();
    soundEngine.playSeCommand();
    setShowGateIntro(false);
    setShowBossIntro(false);
    setLastMatchUnlock(null);
    const clamped = Math.max(1, Math.min(MAX_DUNGEON_LEVEL, targetLevel));
    setSelectedLevelByMode((prev) => ({ ...prev, [currentMapPattern]: clamped }));

    if (mode === 'CARRY_SURVIVORS') {
      const { draft, carriedCount, recruitedCount } = buildNextLevelPartyDraft(gameState.heroes);
      setPartyDraft(syncDraftWithSeparators(draft, squadSeparators));
      setCarryOverNotice({ carriedCount, recruitedCount });
      setDismissRemaining(1);
    } else if (mode === 'RECRUIT_ALL') {
      setPartyDraft(syncDraftWithSeparators(generateRandomPartyDraft(true), squadSeparators));
      setCarryOverNotice(null);
      setDismissRemaining(0);
    } else {
      setCarryOverNotice(null);
      setDismissRemaining(0);
    }

    setGameState((prev) => ({ ...prev, phase: 'LINEUP', dungeonLevel: clamped }));
  };

  const handleConfirmSortie = () => {
    const filled = fillAnyVacantSlots(partyDraft);
    setPartyDraft(filled);
    soundEngine.unlock();
    soundEngine.playSeCommand();
    setShowBossIntro(false);
    setLastMatchUnlock(null);
    setCarryOverNotice(null);
    prevTotalHeroLevelRef.current = filled.length;
    prevTotalTrapsRef.current = 0;
    setGameState((prev) =>
      startExpedition(
        prev.mapPattern,
        prev.debugMode,
        filled.map((d) => d.jobId),
        preferredFormation,
        selectedDungeonLevel,
        progression,
        filled,
        squadSeparators
      )
    );
    setShowGateIntro(true);
  };

  const handleStart = () => {
    openLineupForLevel(selectedDungeonLevel, 'KEEP');
  };

  const handleRematch = () => {
    // 敗北後の再戦は全員新しく再募集、勝利後の同Lv再戦は生存者引継ぎ！
    openLineupForLevel(
      gameState.dungeonLevel,
      gameState.result?.victory ? 'CARRY_SURVIVORS' : 'RECRUIT_ALL'
    );
  };

  const handleNextLevel = () => {
    // 魔王城レベルが上がるとき：生存者は次の魔王城へ引き継ぎ（レベル・アイテムは出撃時にリセット！）
    openLineupForLevel(
      Math.min(MAX_DUNGEON_LEVEL, gameState.dungeonLevel + 1),
      'CARRY_SURVIVORS'
    );
  };

  const handleOpenEnding = () => {
    soundEngine.playSeLevelUp();
    setGameState((prev) => ({ ...prev, phase: 'ENDING' }));
  };

  const handleFinishGateIntro = useCallback(() => {
    setShowGateIntro(false);
  }, []);

  const handleFinishBossIntro = useCallback(() => {
    setShowBossIntro(false);
  }, []);

  const handleBackToLobby = () => {
    setShowGateIntro(false);
    setShowBossIntro(false);
    setCarryOverNotice(null);
    setDismissRemaining(0);
    let nextDraft = partyDraft;
    // 勝利リザルトからロビーへ戻る際も生存者を引き継いだ状態にする！
    if (gameState.phase === 'RESULT' && gameState.result?.victory) {
      const { draft } = buildNextLevelPartyDraft(gameState.heroes);
      nextDraft = syncDraftWithSeparators(draft, squadSeparators);
      const unlockedNext = Math.min(MAX_DUNGEON_LEVEL, gameState.dungeonLevel + 1);
      setSelectedLevelByMode((prev) => ({
        ...prev,
        [gameState.mapPattern]: Math.max(prev[gameState.mapPattern], unlockedNext),
      }));
    }
    const filled = fillAnyVacantSlots(nextDraft);
    setPartyDraft(filled);
    setGameState((prev) =>
      createLobbyState(
        prev.mapPattern,
        prev.debugMode,
        filled.map((d) => d.jobId),
        preferredFormation,
        selectedLevelByMode[prev.mapPattern] ?? 1,
        progression,
        filled,
        squadSeparators
      )
    );
  };

  const handleSelectHero = (heroId: string) => {
    setFollowSignal((n) => n + 1);
    setGameState((prev) => ({
      ...prev,
      selectedHeroId: heroId,
      regroupSelecting: false,
    }));
  };

  const handleBasicCommand = (cmd: HeroCommand) => {
    soundEngine.playSeCommand();
    setGameState((prev) => issueBasicCommand(prev, prev.selectedHeroId, cmd));
  };

  const handleToggleRegroupSelect = () => {
    soundEngine.playSeCommand();
    setGameState((prev) => ({ ...prev, regroupSelecting: !prev.regroupSelecting }));
  };

  const handleChooseRegroupTarget = (targetHeroId: string) => {
    soundEngine.playSeCommand();
    setGameState((prev) =>
      issueBasicCommand(prev, prev.selectedHeroId, 'REGROUP', targetHeroId)
    );
  };

  const handleTapMapCell = (pos: GridPos) => {
    soundEngine.playSeCommand();
    setGameState((prev) => issueMapTapMove(prev, pos));
  };

  const handleRally = () => {
    soundEngine.playSeCommand();
    setGameState((prev) => {
      if (prev.skills.rallyCooldown > 0) return prev;
      if (prev.rallySelecting) {
        return castKingRally(prev);
      }
      return {
        ...prev,
        rallySelecting: true,
        regroupSelecting: false,
      };
    });
  };
  const handleCancelRally = () => {
    soundEngine.playSeCommand();
    setGameState((prev) => cancelKingRally(prev));
  };
  const handleRescue = () => {
    soundEngine.playSeCommand();
    setGameState((prev) => castKingRescue(prev));
  };
  const handleEncourage = () => {
    soundEngine.playSeCommand();
    setGameState((prev) => castKingEncourage(prev));
  };
  const handleChangeFormation = (mode: FormationMode) => {
    soundEngine.playSeCommand();
    const nextSeps = presetToSeparators(mode);
    setPreferredFormation(mode);
    setSquadSeparators(nextSeps);
    setGameState((prev) => setPartyFormation(prev, mode));
  };

  return (
    <PhoneFrame containerRef={phoneContainerRef}>
      {gameState.phase === 'LOBBY' && (
        <>
          <LobbyScreen
            mapPattern={gameState.mapPattern}
            dungeonLevel={selectedDungeonLevel}
            progression={progression}
            debugMode={gameState.debugMode}
            showDebugToggle={debugUnlocked}
            bgmMuted={bgmMuted}
            partyDraft={fillAnyVacantSlots(partyDraft)}
            onChangeMapPattern={handleChangeMapPattern}
            onChangeDungeonLevel={handleChangeDungeonLevel}
            onResetDungeonLevel={handleResetDungeonLevel}
            onOpenCollection={() => setCollectionOpen(true)}
            onToggleDebug={handleToggleDebug}
            onToggleMute={handleToggleMute}
            onRecruitAll={handleRecruitAll}
            onStart={handleStart}
          />
          {collectionOpen && (
            <CollectionModal
              progression={progression}
              onClose={() => setCollectionOpen(false)}
            />
          )}
        </>
      )}

      {gameState.phase === 'LINEUP' && (
        <LineupScreen
          mapPattern={gameState.mapPattern}
          dungeonLevel={selectedDungeonLevel}
          partyDraft={partyDraft}
          formationMode={preferredFormation}
          squadSeparators={squadSeparators}
          carryOverNotice={carryOverNotice}
          dismissRemaining={dismissRemaining}
          onReorderDraft={handleReorderLineupDraft}
          onChangeFormation={handleChangeLineupFormation}
          onChangeSeparators={handleChangeLineupSeparators}
          onDismissMember={handleDismissMember}
          onHireRandomMember={handleHireRandomMember}
          onHireAllVacant={handleHireAllVacant}
          onShuffleOrder={handleShuffleLineupOrder}
          onRerollNames={handleRerollLineupNames}
          onBackToLobby={handleBackToLobby}
          onConfirmSortie={handleConfirmSortie}
        />
      )}

      {gameState.phase === 'EXPLORING' && showGateIntro && (
        <CastleGateIntro heroes={gameState.heroes} onComplete={handleFinishGateIntro} />
      )}

      {gameState.phase === 'EXPLORING' && !showGateIntro && (
        <>
          <TopBar
            state={gameState}
            bgmMuted={bgmMuted}
            showDebugToggle={debugUnlocked}
            onToggleMute={handleToggleMute}
            onOpenMap={() => setGameState((prev) => ({ ...prev, mapOverlayOpen: true }))}
            onToggleDebug={handleToggleDebug}
            onDebugTriggerOverdrive={handleDebugTriggerOverdrive}
          />
          <MazeViewport
            state={gameState}
            followSignal={followSignal}
            onSelectHero={handleSelectHero}
            onTapWorldTile={handleTapMapCell}
            onInspectCommand={() => handleBasicCommand('INSPECT')}
            onCancelRally={handleCancelRally}
          />
          <PartyDock
            state={gameState}
            onSelectHero={handleSelectHero}
            onChooseRegroupTarget={handleChooseRegroupTarget}
            onChangeFormation={handleChangeFormation}
            onChangeSeparators={handleChangeLiveSeparators}
            onReorderHeroes={handleReorderLiveHeroes}
          />
          <CommandBar
            state={gameState}
            onBasicCommand={handleBasicCommand}
            onToggleRegroupSelect={handleToggleRegroupSelect}
            onRally={handleRally}
            onCancelRally={handleCancelRally}
            onRescue={handleRescue}
            onEncourage={handleEncourage}
          />
          {gameState.mapOverlayOpen && (
            <MapOverlayModal
              state={gameState}
              onClose={() => setGameState((prev) => ({ ...prev, mapOverlayOpen: false }))}
              onTapCell={handleTapMapCell}
              onChangeAssignMode={(mode) =>
                setGameState((prev) => ({ ...prev, mapAssignMode: mode }))
              }
            />
          )}
        </>
      )}

      {gameState.phase === 'BOSS_BATTLE' && showBossIntro && (
        <BossIntroCutscene state={gameState} onComplete={handleFinishBossIntro} />
      )}

      {gameState.phase === 'BOSS_BATTLE' && !showBossIntro && (
        <BossBattleView
          state={gameState}
          bgmMuted={bgmMuted}
          showDebugToggle={debugUnlocked}
          onToggleMute={handleToggleMute}
          onToggleDebug={handleToggleDebug}
        />
      )}

      {gameState.phase === 'RESULT' && (
        <ResultScreen
          state={gameState}
          unlockInfo={lastMatchUnlock}
          onNextLevel={handleNextLevel}
          onOpenEnding={handleOpenEnding}
          onRematch={handleRematch}
          onBackToLobby={handleBackToLobby}
        />
      )}

      {gameState.phase === 'ENDING' && (
        <EndingScreen
          state={gameState}
          progression={progression}
          onStartNewGamePlus={handleResetDungeonLevel}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </PhoneFrame>
  );
};

export default App;

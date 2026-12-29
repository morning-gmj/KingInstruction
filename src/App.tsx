import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BossBattleView } from './components/BossBattleView';
import { BossIntroCutscene } from './components/BossIntroCutscene';
import { CastleGateIntro } from './components/CastleGateIntro';
import { CollectionModal } from './components/CollectionModal';
import { CommandBar } from './components/CommandBar';
import { LineupScreen } from './components/LineupScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { MapOverlayModal } from './components/MapOverlayModal';
import { MazeViewport } from './components/MazeViewport';
import { PartyDock } from './components/PartyDock';
import { PhoneFrame } from './components/PhoneFrame';
import { ResultScreen } from './components/ResultScreen';
import { TopBar } from './components/TopBar';
import {
  cancelKingRally,
  castKingEncourage,
  castKingRally,
  castKingRescue,
  createLobbyState,
  issueBasicCommand,
  issueMapTapMove,
  setPartyFormation,
  startExpedition,
  tickGame,
} from './game/engine';
import {
  generateRandomPartyDraft,
  MVP_JOB_IDS,
  pickRandomHeroName,
} from './game/jobs';
import {
  loadProgression,
  ProgressionData,
  recordMatchIntoProgression,
} from './game/progression';
import { BgmTrack, soundEngine } from './game/sound';
import {
  FormationMode,
  GameState,
  GridPos,
  HeroCommand,
  MapPattern,
  PartyMemberDraft,
} from './game/types';

export const App: React.FC = () => {
  const [partyDraft, setPartyDraft] = useState<PartyMemberDraft[]>(() =>
    generateRandomPartyDraft()
  );
  const [preferredFormation, setPreferredFormation] = useState<FormationMode>('DUOS');
  const [progression, setProgression] = useState<ProgressionData>(() => loadProgression());
  const [selectedDungeonLevel, setSelectedDungeonLevel] = useState<number>(() =>
    loadProgression().maxUnlockedLevel
  );
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [lastMatchUnlock, setLastMatchUnlock] = useState<{
    newUnlockedLevel: boolean;
    newCatalogCount: number;
  } | null>(null);
  const [showGateIntro, setShowGateIntro] = useState(false);
  const [showBossIntro, setShowBossIntro] = useState(false);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [gameState, setGameState] = useState<GameState>(() => {
    const prog = loadProgression();
    const initialDraft = generateRandomPartyDraft();
    return createLobbyState(
      'BALANCED',
      false,
      initialDraft.map((d) => d.jobId),
      'DUOS',
      prog.maxUnlockedLevel,
      prog,
      initialDraft
    );
  });
  const prevPhaseRef = useRef<GameState['phase']>('LOBBY');

  // EXPLORING -> BOSS_BATTLE でカットシーン、RESULT 遷移時にやりこみ図鑑＆レベル解放を記録！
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

  const handleChangeMapPattern = (mapPattern: MapPattern) => {
    setGameState((prev) => ({ ...prev, mapPattern }));
  };

  const handleToggleDebug = () => {
    setGameState((prev) => ({ ...prev, debugMode: !prev.debugMode }));
  };

  const handleChangeDungeonLevel = (lv: number) => {
    setSelectedDungeonLevel(lv);
    // レベルごとに勇者一行＆名前をランダムに入れ替える！
    setPartyDraft(generateRandomPartyDraft());
  };

  const handleCyclePartySlot = (slotIndex: number) => {
    setPartyDraft((prev) => {
      const next = [...prev];
      const currentIdx = MVP_JOB_IDS.indexOf(next[slotIndex].jobId);
      const nextJob = MVP_JOB_IDS[(currentIdx + 1) % MVP_JOB_IDS.length];
      next[slotIndex] = { ...next[slotIndex], jobId: nextJob };
      return next;
    });
  };

  const handleShuffleParty = () => {
    setPartyDraft(generateRandomPartyDraft());
  };

  const handleSwapLineupOrder = (idxA: number, idxB: number) => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      if (idxA < 0 || idxB < 0 || idxA >= prev.length || idxB >= prev.length) return prev;
      const next = [...prev];
      [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
      return next;
    });
  };

  const handleShuffleLineupOrder = () => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const handleRerollLineupNames = () => {
    soundEngine.playSeCommand();
    setPartyDraft((prev) => {
      const used = new Set<string>();
      return prev.map((m) => ({ ...m, name: pickRandomHeroName(used) }));
    });
  };

  const openLineupForLevel = (targetLevel: number, randomizeParty: boolean) => {
    soundEngine.unlock();
    soundEngine.playSeCommand();
    setShowGateIntro(false);
    setShowBossIntro(false);
    setLastMatchUnlock(null);
    setSelectedDungeonLevel(targetLevel);
    if (randomizeParty) {
      setPartyDraft(generateRandomPartyDraft());
    }
    setGameState((prev) => ({ ...prev, phase: 'LINEUP', dungeonLevel: targetLevel }));
  };

  const handleConfirmSortie = () => {
    soundEngine.unlock();
    soundEngine.playSeCommand();
    setShowBossIntro(false);
    setLastMatchUnlock(null);
    prevTotalHeroLevelRef.current = partyDraft.length;
    prevTotalTrapsRef.current = 0;
    setGameState((prev) =>
      startExpedition(
        prev.mapPattern,
        prev.debugMode,
        partyDraft.map((d) => d.jobId),
        preferredFormation,
        selectedDungeonLevel,
        progression,
        partyDraft
      )
    );
    setShowGateIntro(true);
  };

  const handleStart = () => {
    openLineupForLevel(selectedDungeonLevel, false);
  };

  const handleRematch = () => {
    openLineupForLevel(gameState.dungeonLevel, true);
  };

  const handleNextLevel = () => {
    // 次のレベルへ進む際は勇者一行を新しくランダム入替して並び順決定パートへ！
    openLineupForLevel(gameState.dungeonLevel + 1, true);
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
    setGameState((prev) =>
      createLobbyState(
        prev.mapPattern,
        prev.debugMode,
        partyDraft.map((d) => d.jobId),
        preferredFormation,
        selectedDungeonLevel,
        progression,
        partyDraft
      )
    );
  };

  const handleSelectHero = (heroId: string) => {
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
    setGameState((prev) => castKingRally(prev));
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
    setPreferredFormation(mode);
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
            bgmMuted={bgmMuted}
            partyDraft={partyDraft}
            onChangeMapPattern={handleChangeMapPattern}
            onChangeDungeonLevel={handleChangeDungeonLevel}
            onOpenCollection={() => setCollectionOpen(true)}
            onToggleDebug={handleToggleDebug}
            onToggleMute={handleToggleMute}
            onCyclePartySlot={handleCyclePartySlot}
            onShuffleParty={handleShuffleParty}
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
          dungeonLevel={selectedDungeonLevel}
          partyDraft={partyDraft}
          formationMode={preferredFormation}
          onSwapOrder={handleSwapLineupOrder}
          onChangeFormation={(mode) => {
            soundEngine.playSeCommand();
            setPreferredFormation(mode);
          }}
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
            onToggleMute={handleToggleMute}
            onOpenMap={() => setGameState((prev) => ({ ...prev, mapOverlayOpen: true }))}
            onToggleDebug={handleToggleDebug}
          />
          <MazeViewport
            state={gameState}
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
          onToggleMute={handleToggleMute}
          onToggleDebug={handleToggleDebug}
        />
      )}

      {gameState.phase === 'RESULT' && (
        <ResultScreen
          state={gameState}
          unlockInfo={lastMatchUnlock}
          onNextLevel={handleNextLevel}
          onRematch={handleRematch}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </PhoneFrame>
  );
};

export default App;

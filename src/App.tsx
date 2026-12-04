import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HandsGuide } from './components/hands/HandsGuide';
import { KeyboardThemeModal } from './components/keyboard/KeyboardThemeModal';
import { VirtualKeyboard } from './components/keyboard/VirtualKeyboard';
import { SyllableQueue } from './components/queue/SyllableQueue';
import { CapsLockBanner } from './components/stage/CapsLockBanner';
import {
  HomeCheckinOverlay,
  type StartGuidePhase,
} from './components/stage/HomeCheckinOverlay';
import {
  calculateAcornReward,
  MasteryGateModal,
} from './components/stage/MasteryGateModal';
import { Stage20CompletionModal } from './components/stage/Stage20CompletionModal';
import { ProfileModal } from './components/stage/ProfileModal';
import { StageBackdrop } from './components/stage/StageBackdrop';
import { StatsBar } from './components/stage/StatsBar';
import {
  CURRICULUM_STAGES,
  evaluateMasteryGate,
  getNextStage,
  getStageById,
} from './constants/curriculum';
import { type FingerId, KEYBOARD_SSOT } from './constants/keyboardLayout';
import {
  APP_FONTS,
  type AppFontId,
  getPracticeFontStyle,
  KEYBOARD_THEMES,
  type KeyboardThemeId,
} from './constants/keyboardThemes';
import { STAGE_THEMES, type StageThemeId } from './constants/stageThemes';
import { getStoryBreakPanel, getStoryForStage } from './constants/stories';
import {
  buildStageWaveSteps,
  CONVERGE_REST_MS,
  WAVE_ACTIVE_MS,
  WAVE_GAP_MS,
  type WaveStep,
} from './constants/waveGuide';
import { type EngineSessionState } from './engine/TypingEngine';
import { useTypingEngine } from './hooks/useTypingEngine';
import {
  addStudentProfile,
  claimCrownForActiveProfile,
  deleteStudentProfile,
  getActiveProfile,
  loadProgress,
  markBackspaceTipSeen,
  recordStageResult,
  renameStudentProfile,
  saveProgress,
  setActiveProfile,
  type UserProgressV1,
} from './storage/progressStorage';
import {
  initSheetConnectionFromLocation,
  reportToSheet,
} from './storage/sheetReporter';
import { soundSynth } from './utils/soundSynth';

const HOME_CHECKIN_FINGERS: readonly FingerId[] = ['left_index', 'right_index'];
const THUMB_FINGERS: readonly FingerId[] = ['left_thumb', 'right_thumb'];

export function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const stageBodyRef = useRef<HTMLDivElement>(null);
  const [coreScale, setCoreScale] = useState(1);
  const [isMuted, setIsMuted] = useState(() => soundSynth.isMuted());
  const [progress, setProgress] = useState<UserProgressV1>(() => loadProgress());
  const [sheetUrl] = useState<string | null>(() =>
    initSheetConnectionFromLocation(),
  );
  const isSheetConnected = Boolean(sheetUrl);
  const [currentStageId, setCurrentStageId] = useState('1');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isStageMenuOpen, setIsStageMenuOpen] = useState(false);
  const [isEncyclopediaOpen, setIsEncyclopediaOpen] = useState(false);
  const [isSetJustCompleted, setIsSetJustCompleted] = useState(false);
  const [rechallengeQueue, setRechallengeQueue] = useState<string[]>([]);

  const activeProfile = useMemo(() => getActiveProfile(progress), [progress]);

  const unlockedThemeIds = useMemo(
    () => new Set<string>(['macaron', ...(activeProfile.unlockedThemes ?? [])]),
    [activeProfile.unlockedThemes],
  );
  const unlockedFontIds = useMemo(
    () => new Set<string>(['nanum', ...(activeProfile.unlockedFonts ?? [])]),
    [activeProfile.unlockedFonts],
  );
  const unlockedStageThemeIds = useMemo(
    () =>
      new Set<string>([
        'default',
        ...(activeProfile.unlockedStageThemes ?? []),
      ]),
    [activeProfile.unlockedStageThemes],
  );
  const keyboardThemeId: KeyboardThemeId =
    activeProfile.selectedThemeId &&
    activeProfile.selectedThemeId in KEYBOARD_THEMES &&
    unlockedThemeIds.has(activeProfile.selectedThemeId)
      ? (activeProfile.selectedThemeId as KeyboardThemeId)
      : 'macaron';
  const appFontId: AppFontId =
    activeProfile.selectedFontId &&
    activeProfile.selectedFontId in APP_FONTS &&
    unlockedFontIds.has(activeProfile.selectedFontId)
      ? (activeProfile.selectedFontId as AppFontId)
      : 'nanum';
  const stageThemeId: StageThemeId =
    activeProfile.selectedStageThemeId &&
    activeProfile.selectedStageThemeId in STAGE_THEMES &&
    unlockedStageThemeIds.has(activeProfile.selectedStageThemeId)
      ? (activeProfile.selectedStageThemeId as StageThemeId)
      : 'default';

  const practiceFontStyle = useMemo(
    () => getPracticeFontStyle(appFontId),
    [appFontId],
  );

  const [stageStrokeKey, setStageStrokeKey] = useState(0);
  const [stageCompleteKey, setStageCompleteKey] = useState(0);
  const prevStrokePosRef = useRef({
    syllableIndex: 0,
    strokeIndex: 0,
    stageId: '',
  });

  const handleSelectTheme = useCallback((themeId: KeyboardThemeId) => {
    const cost = KEYBOARD_THEMES[themeId].acornCost;
    setProgress((prev) => {
      const target = getActiveProfile(prev);
      const owned = new Set(['macaron', ...(target.unlockedThemes ?? [])]);
      const isUnlocked = cost === 0 || owned.has(themeId);
      const currentAcorns = target.acorns ?? 0;

      if (!isUnlocked && currentAcorns < cost) {
        return prev;
      }

      return {
        ...prev,
        profiles: prev.profiles.map((p) => {
          if (p.id !== target.id) return p;
          return {
            ...p,
            acorns: isUnlocked ? currentAcorns : currentAcorns - cost,
            unlockedThemes: isUnlocked
              ? Array.from(owned)
              : Array.from(new Set([...owned, themeId])),
            selectedThemeId: themeId,
            updatedAt: new Date().toISOString(),
          };
        }),
      };
    });
  }, []);

  const handleSelectFont = useCallback((fontId: AppFontId) => {
    const cost = APP_FONTS[fontId].acornCost;
    setProgress((prev) => {
      const target = getActiveProfile(prev);
      const owned = new Set(['nanum', ...(target.unlockedFonts ?? [])]);
      const isUnlocked = cost === 0 || owned.has(fontId);
      const currentAcorns = target.acorns ?? 0;

      if (!isUnlocked && currentAcorns < cost) {
        return prev;
      }

      return {
        ...prev,
        profiles: prev.profiles.map((p) => {
          if (p.id !== target.id) return p;
          return {
            ...p,
            acorns: isUnlocked ? currentAcorns : currentAcorns - cost,
            unlockedFonts: isUnlocked
              ? Array.from(owned)
              : Array.from(new Set([...owned, fontId])),
            selectedFontId: fontId,
            updatedAt: new Date().toISOString(),
          };
        }),
      };
    });
  }, []);

  const handleSelectStageTheme = useCallback(
    (nextStageThemeId: StageThemeId) => {
      const cost = STAGE_THEMES[nextStageThemeId].acornCost;
      setProgress((prev) => {
        const target = getActiveProfile(prev);
        const owned = new Set([
          'default',
          ...(target.unlockedStageThemes ?? []),
        ]);
        const isUnlocked = cost === 0 || owned.has(nextStageThemeId);
        const currentAcorns = target.acorns ?? 0;

        if (!isUnlocked && currentAcorns < cost) {
          return prev;
        }

        return {
          ...prev,
          profiles: prev.profiles.map((p) => {
            if (p.id !== target.id) return p;
            return {
              ...p,
              acorns: isUnlocked ? currentAcorns : currentAcorns - cost,
              unlockedStageThemes: isUnlocked
                ? Array.from(owned)
                : Array.from(new Set([...owned, nextStageThemeId])),
              selectedStageThemeId: nextStageThemeId,
              updatedAt: new Date().toISOString(),
            };
          }),
        };
      });
    },
    [],
  );
  const unlockedStageIds = useMemo(
    () => new Set(activeProfile.unlockedStageIds),
    [activeProfile.unlockedStageIds],
  );
  const clearedStageIds = useMemo(
    () => new Set(activeProfile.clearedStageIds),
    [activeProfile.clearedStageIds],
  );

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    const el = stageBodyRef.current;
    if (!el) return;
    const updateScale = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setCoreScale(Math.min(width / 1120, height / 660, 1));
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const currentStage = useMemo(
    () => getStageById(currentStageId),
    [currentStageId],
  );
  const nextStage = useMemo(() => {
    if (rechallengeQueue.length > 0) {
      const idx = rechallengeQueue.indexOf(currentStageId);
      if (idx >= 0 && idx + 1 < rechallengeQueue.length) {
        return getStageById(rechallengeQueue[idx + 1]);
      }
      return undefined;
    }
    const sequential = getNextStage(currentStageId);
    if (sequential) return sequential;
    // 20단계 단독 완료 시, 이번 회차에서 아직 완료하지 않은 가장 앞선 단계로 이동
    const clearedSet = new Set(activeProfile.clearedStageIds);
    return CURRICULUM_STAGES.find((stage) => !clearedSet.has(stage.id));
  }, [currentStageId, rechallengeQueue, activeProfile.clearedStageIds]);
  const isRechallengeTrackEnd =
    rechallengeQueue.length > 0 &&
    rechallengeQueue.indexOf(currentStageId) === rechallengeQueue.length - 1;
  const stageAllowedKeyCodes = useMemo(
    () => new Set(currentStage.allowedKeyCodes),
    [currentStage.allowedKeyCodes],
  );
  const currentStory = useMemo(
    () => getStoryForStage(currentStage.id),
    [currentStage.id],
  );

  const [pendingHarvestAcorns, setPendingHarvestAcorns] = useState(0);
  const [pouchBounceKey, setPouchBounceKey] = useState(0);
  const [crownBounceKey, setCrownBounceKey] = useState(0);

  const handleSessionComplete = useCallback(
    (finalState: EngineSessionState) => {
      const evaluation = evaluateMasteryGate(finalState.accuracy);
      const reward = calculateAcornReward(
        finalState.accuracy,
        finalState.streakMax,
        evaluation.passed,
      );
      const upcoming = getNextStage(finalState.stageId);
      const prevClearedSet = new Set(activeProfile.clearedStageIds);
      const wasAll20Cleared = CURRICULUM_STAGES.every((s) =>
        prevClearedSet.has(s.id),
      );
      if (evaluation.passed) {
        prevClearedSet.add(finalState.stageId);
      }
      const isNowAll20Cleared = CURRICULUM_STAGES.every((s) =>
        prevClearedSet.has(s.id),
      );
      setIsSetJustCompleted(!wasAll20Cleared && isNowAll20Cleared);
      setPendingHarvestAcorns(reward.total);
      if (sheetUrl) {
        void reportToSheet(sheetUrl, {
          action: 'record',
          studentId: activeProfile.id,
          studentName: activeProfile.name,
          stageId: currentStage.id,
          stageTitle: currentStage.title,
          accuracy: finalState.accuracy,
          passed: evaluation.passed,
          acornsEarned: reward.total,
          completedAt: new Date().toISOString(),
        });
      }
      setProgress((prev) =>
        recordStageResult(
          prev,
          finalState.stageId,
          finalState.accuracy,
          evaluation.passed,
          upcoming?.id,
          reward.total,
        ),
      );
    },
    [
      sheetUrl,
      activeProfile.id,
      activeProfile.name,
      activeProfile.clearedStageIds,
      currentStage.id,
      currentStage.title,
    ],
  );

  const handleAcornLanded = useCallback(() => {
    setPendingHarvestAcorns((prev) => Math.max(0, prev - 1));
    setPouchBounceKey((prev) => prev + 1);
  }, []);

  const {
    state,
    handleContainerKeyDown,
    skipHomeCheckin,
    continueNextSet,
    restartSession,
  } = useTypingEngine({
    stageId: currentStage.id,
    correctionMode: currentStage.correctionMode,
    syllablePool: currentStage.syllablePool,
    sets: currentStage.sets,
    enableHomeCheckin: true,
    onSessionComplete: handleSessionComplete,
  });

  // 스테이지 배경/카드 타격감 및 글자 완성 VFX 트리거
  useEffect(() => {
    const prev = prevStrokePosRef.current;
    if (prev.stageId !== currentStage.id) {
      prevStrokePosRef.current = {
        stageId: currentStage.id,
        syllableIndex: state.currentSyllableIndex,
        strokeIndex: state.currentStrokeIndex,
      };
      return;
    }

    if (
      state.currentSyllableIndex > prev.syllableIndex ||
      (state.isSessionCompleted && !state.isHomeCheckinActive)
    ) {
      setStageStrokeKey((k) => k + 1);
      setStageCompleteKey((k) => k + 1);
    } else if (state.currentStrokeIndex > prev.strokeIndex) {
      setStageStrokeKey((k) => k + 1);
    }

    prevStrokePosRef.current = {
      stageId: currentStage.id,
      syllableIndex: state.currentSyllableIndex,
      strokeIndex: state.currentStrokeIndex,
    };
  }, [
    currentStage.id,
    state.currentSyllableIndex,
    state.currentStrokeIndex,
    state.isSessionCompleted,
    state.isHomeCheckinActive,
  ]);

  const waveSteps = useMemo(
    () =>
      buildStageWaveSteps(
        currentStage.id,
        currentStage.kind,
        stageAllowedKeyCodes,
      ),
    [currentStage.id, currentStage.kind, stageAllowedKeyCodes],
  );
  const requiresSpaceConfirmAfterGuide =
    currentStage.id === '18' || currentStage.id === '19';
  const [startPhase, setStartPhase] = useState<StartGuidePhase>('checkin');
  const [waveStepIndex, setWaveStepIndex] = useState(-1);
  const [isWaveGap, setIsWaveGap] = useState(false);

  const playWaveStepSound = useCallback((step: WaveStep | undefined) => {
    if (!step) return;
    if (step.soundType === 'shiftHold') {
      soundSynth.playShiftHold();
    } else if (step.soundType === 'shiftCombo') {
      soundSynth.playShiftCombo();
    } else {
      soundSynth.playFingerNote(step.fingers[0]);
    }
  }, []);

  // 스테이지 진입 또는 재시작 시 항상 1단계(ㄹ·ㅓ 자세 잡기)로 초기화
  useEffect(() => {
    if (state.isHomeCheckinActive) {
      setStartPhase('checkin');
      setWaveStepIndex(-1);
      setIsWaveGap(false);
    }
  }, [state.isHomeCheckinActive, currentStageId]);

  // 2단계(웨이브) -> 18·19단계는 Space 대기, 그 외는 500ms 전환 휴지기 후 본 연습 진입
  useEffect(() => {
    if (
      !state.isHomeCheckinActive ||
      startPhase === 'checkin' ||
      startPhase === 'awaitSpace'
    ) {
      return;
    }

    if (waveSteps.length === 0) {
      skipHomeCheckin();
      soundSynth.playPracticeStart();
      return;
    }

    if (startPhase === 'wave') {
      if (waveStepIndex < 0) {
        setWaveStepIndex(0);
        setIsWaveGap(false);
        playWaveStepSound(waveSteps[0]);
        return;
      }

      const step = waveSteps[waveStepIndex];
      const nextStep = waveSteps[waveStepIndex + 1];
      if (!isWaveGap) {
        const activeDur = step?.durationMs ?? WAVE_ACTIVE_MS;
        const timer = window.setTimeout(() => {
          if (waveStepIndex + 1 >= waveSteps.length) {
            if (requiresSpaceConfirmAfterGuide) {
              setStartPhase('awaitSpace');
              setWaveStepIndex(-1);
              setIsWaveGap(false);
              if (currentStage.id === '18') {
                soundSynth.playFingerNote('right_thumb');
              }
            } else {
              setStartPhase('converge');
              setWaveStepIndex(-1);
              setIsWaveGap(false);
            }
          } else if (nextStep?.soundType === 'shiftCombo') {
            const nextIdx = waveStepIndex + 1;
            setWaveStepIndex(nextIdx);
            setIsWaveGap(false);
            playWaveStepSound(waveSteps[nextIdx]);
          } else {
            setIsWaveGap(true);
          }
        }, activeDur);
        return () => window.clearTimeout(timer);
      }

      const gapTimer = window.setTimeout(() => {
        const nextIdx = waveStepIndex + 1;
        setWaveStepIndex(nextIdx);
        setIsWaveGap(false);
        playWaveStepSound(waveSteps[nextIdx]);
      }, WAVE_GAP_MS);
      return () => window.clearTimeout(gapTimer);
    }

    if (startPhase === 'converge') {
      const convergeTimer = window.setTimeout(() => {
        skipHomeCheckin();
        soundSynth.playPracticeStart();
      }, CONVERGE_REST_MS);
      return () => window.clearTimeout(convergeTimer);
    }
  }, [
    state.isHomeCheckinActive,
    startPhase,
    waveStepIndex,
    isWaveGap,
    waveSteps,
    requiresSpaceConfirmAfterGuide,
    currentStage.id,
    playWaveStepSound,
    skipHomeCheckin,
  ]);

  const isCheckinPhase = state.isHomeCheckinActive && startPhase === 'checkin';
  const isAwaitSpacePhase =
    state.isHomeCheckinActive && startPhase === 'awaitSpace';
  const isWaveActive =
    state.isHomeCheckinActive &&
    startPhase === 'wave' &&
    !isWaveGap &&
    waveStepIndex >= 0;
  const activeWaveStep = isWaveActive ? waveSteps[waveStepIndex] : undefined;
  const stageFingers = useMemo(
    () => Array.from(new Set(waveSteps.flatMap((s) => s.fingers))),
    [waveSteps],
  );
  const stageWaveKeyCodes = useMemo(
    () => Array.from(new Set(waveSteps.flatMap((s) => s.keyCodes))),
    [waveSteps],
  );

  const { preparedKeyCodes, preparedFingers } = useMemo(() => {
    if (
      state.isHomeCheckinActive ||
      state.isSetBreakActive ||
      state.isSessionCompleted
    ) {
      return { preparedKeyCodes: [] as string[], preparedFingers: [] as FingerId[] };
    }
    const target = state.queue[state.currentSyllableIndex];
    if (!target) {
      return { preparedKeyCodes: [] as string[], preparedFingers: [] as FingerId[] };
    }
    const codes = Array.from(new Set(target.keyCodes));
    const fingers = Array.from(
      new Set(
        codes
          .map((c) => KEYBOARD_SSOT[c]?.finger)
          .filter((f): f is FingerId => Boolean(f)),
      ),
    );
    return { preparedKeyCodes: codes, preparedFingers: fingers };
  }, [
    state.isHomeCheckinActive,
    state.isSetBreakActive,
    state.isSessionCompleted,
    state.queue,
    state.currentSyllableIndex,
  ]);

  const showBackspaceCoachmark =
    !activeProfile.hasSeenBackspaceTip &&
    !state.isHomeCheckinActive &&
    !state.isSetBreakActive &&
    currentStage.correctionMode === 'backspace' &&
    state.isErrorState;

  const wasShowingCoachmarkRef = useRef(false);
  useEffect(() => {
    if (
      wasShowingCoachmarkRef.current &&
      !state.isErrorState &&
      currentStage.correctionMode === 'backspace'
    ) {
      setProgress((prev) => markBackspaceTipSeen(prev));
    }
    wasShowingCoachmarkRef.current = showBackspaceCoachmark;
  }, [showBackspaceCoachmark, state.isErrorState, currentStage.correctionMode]);

  useEffect(() => {
    if (!isProfileOpen) {
      stageRef.current?.focus();
    }
  }, [currentStageId, isProfileOpen]);

  const focusStage = () => {
    stageRef.current?.focus();
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    soundSynth.setMuted(next);
    setIsMuted(next);
    focusStage();
  };

  const handleRestart = () => {
    setIsSetJustCompleted(false);
    setPendingHarvestAcorns(0);
    restartSession();
    focusStage();
  };

  const handleSelectStage = (stageId: string) => {
    if (!unlockedStageIds.has(stageId)) return;
    setIsEncyclopediaOpen(false);
    setIsSetJustCompleted(false);
    setRechallengeQueue([]);
    setPendingHarvestAcorns(0);
    if (stageId === currentStageId) {
      restartSession();
    } else {
      setCurrentStageId(stageId);
    }
    focusStage();
  };

  const handlePrepareStageFromEncyclopedia = (stageId: string) => {
    if (!unlockedStageIds.has(stageId)) return;
    setIsSetJustCompleted(false);
    setRechallengeQueue([]);
    setPendingHarvestAcorns(0);
    if (stageId === currentStageId) {
      restartSession();
    } else {
      setCurrentStageId(stageId);
    }
  };

  const handlePrepareRechallengeFromEncyclopedia = (stageIds: string[]) => {
    if (stageIds.length === 0) return;
    setIsSetJustCompleted(false);
    setPendingHarvestAcorns(0);
    setRechallengeQueue(stageIds);
    if (stageIds[0] === currentStageId) {
      restartSession();
    } else {
      setCurrentStageId(stageIds[0]);
    }
  };

  const handleCompleteRechallenge = () => {
    setRechallengeQueue([]);
    setIsSetJustCompleted(false);
    setPendingHarvestAcorns(0);
    restartSession();
    setIsEncyclopediaOpen(true);
  };

  const handleClaimCrown = () => {
    setProgress((prev) => claimCrownForActiveProfile(prev));
  };

  const handleGoNextStage = () => {
    setIsSetJustCompleted(false);
    if (!nextStage) {
      setRechallengeQueue([]);
      return;
    }
    setPendingHarvestAcorns(0);
    setCurrentStageId(nextStage.id);
    focusStage();
  };

  const handleSelectProfile = (profileId: string) => {
    setProgress((prev) => {
      const next = setActiveProfile(prev, profileId);
      const profile = getActiveProfile(next);
      if (!profile.unlockedStageIds.includes(currentStageId)) {
        setCurrentStageId(profile.unlockedStageIds[0] ?? '1');
      }
      return next;
    });
    setIsProfileOpen(false);
    focusStage();
  };

  const handleAddProfile = (name: string) => {
    setProgress((prev) => addStudentProfile(prev, name));
    setCurrentStageId('1');
  };

  const handleRenameProfile = (profileId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setProgress((prev) => renameStudentProfile(prev, profileId, trimmed));
    if (sheetUrl) {
      void reportToSheet(sheetUrl, {
        action: 'rename',
        studentId: profileId,
        studentName: trimmed,
        completedAt: new Date().toISOString(),
      });
    }
  };

  const handleDeleteProfile = (profileId: string) => {
    setProgress((prev) => {
      const next = deleteStudentProfile(prev, profileId);
      const profile = getActiveProfile(next);
      if (!profile.unlockedStageIds.includes(currentStageId)) {
        setCurrentStageId(profile.unlockedStageIds[0] ?? '1');
      }
      return next;
    });
  };

  return (
    <main className="h-dvh w-full overflow-hidden bg-amber-50/40 flex items-center justify-center p-2">
      {/* 1376 x 768 (16:9) 일체형 반응형 스테이지: 일반 창에서도 세로 스크롤 없이 뷰포트 맞춤 */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (
            isProfileOpen ||
            isStageMenuOpen ||
            isThemeModalOpen ||
            isEncyclopediaOpen
          ) {
            return;
          }
          if (e.code === 'Escape' && !e.repeat && !state.isSessionCompleted) {
            e.preventDefault();
            handleRestart();
            return;
          }
          if (state.isHomeCheckinActive && e.code === 'Space') {
            e.preventDefault();
            if (e.repeat) return;
            if (startPhase === 'checkin') {
              soundSynth.playCheckinConfirm();
              if (waveSteps.length === 0) {
                skipHomeCheckin();
                soundSynth.playPracticeStart();
              } else {
                setStartPhase('wave');
              }
            } else if (startPhase === 'awaitSpace') {
              skipHomeCheckin();
              soundSynth.playPracticeStart();
            }
            return;
          }
          handleContainerKeyDown(e);
        }}
        onClick={() => {
          if (
            !isProfileOpen &&
            !isStageMenuOpen &&
            !isThemeModalOpen &&
            !isEncyclopediaOpen
          ) {
            focusStage();
          }
        }}
        style={{
          width: 'min(100%, 1376px)',
          height: 'min(100%, 768px)',
        }}
        className="relative flex flex-col rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
        aria-label="꼬마 타자 연습 스테이지"
      >
        {/* 상단 1줄 통합 헤더 (단계 드롭다운 + 4x3 도트 프로그레스 + 지표) */}
        <div className="relative z-30 shrink-0">
          <StatsBar
            currentStageId={currentStage.id}
            stageTitle={currentStage.title}
            unlockedStageIds={unlockedStageIds}
            clearedStageIds={clearedStageIds}
            bestAccuracyByStage={activeProfile.bestAccuracyByStage}
            acornCount={Math.max(
              0,
              (activeProfile.acorns ?? 0) - pendingHarvestAcorns,
            )}
            crownCount={activeProfile.crowns ?? 0}
            pouchBounceKey={pouchBounceKey}
            crownBounceKey={crownBounceKey}
            studentName={activeProfile.name}
            isSheetConnected={isSheetConnected}
            queue={state.queue}
            currentIndex={state.currentSyllableIndex}
            totalCount={state.queue.length}
            isSessionCompleted={state.isSessionCompleted}
            isMuted={isMuted}
            onSelectStage={handleSelectStage}
            onOpenProfiles={() => setIsProfileOpen(true)}
            onOpenEncyclopedia={() => setIsEncyclopediaOpen(true)}
            onOpenThemes={() => setIsThemeModalOpen(true)}
            onToggleMute={handleToggleMute}
            onDropdownOpenChange={setIsStageMenuOpen}
          />
        </div>

        {/* 메인 스테이지 영역: 외곽 여백을 활용한 1120×660 핵심 영역 등비율 스케일링 */}
        <div
          ref={stageBodyRef}
          className="relative flex-1 flex items-center justify-center overflow-hidden"
        >
          <StageBackdrop
            stageThemeId={stageThemeId}
            strokeKey={stageStrokeKey}
            completeKey={stageCompleteKey}
          />
          <div
            style={{
              width: 1120,
              height: 660,
              transform: `scale(${coreScale})`,
              transformOrigin: 'center center',
            }}
            className="relative shrink-0 flex flex-col items-center justify-evenly py-1.5"
          >
            {/* Caps Lock 경고 배너 (고정 높이 슬롯 + absolute 오버레이로 레이아웃 시프트 방지) */}
          <div className="relative z-30 w-full h-9 shrink-0 flex items-center justify-center pointer-events-none">
            <div className="absolute top-0 inset-x-0 flex flex-col items-center gap-1">
              <CapsLockBanner visible={state.isCapsLocked} />
            </div>
          </div>

          {/* 상단 중앙: 홈 체크인 또는 큐(고정 높이 슬롯으로 스토리/체크인 전환 시 키보드 밀림 방지) */}
          <div
            style={
              state.isHomeCheckinActive || state.isSetBreakActive
                ? undefined
                : practiceFontStyle
            }
            className="relative z-20 h-32 shrink-0 flex items-center justify-center"
          >
            {state.isHomeCheckinActive ? (
              <HomeCheckinOverlay
                visible={state.isHomeCheckinActive}
                storyPanel={currentStory.panels[0]}
                phase={startPhase}
                stageId={currentStage.id}
                cardMessage={activeWaveStep?.cardMessage}
                hasWaveSteps={waveSteps.length > 0}
              />
            ) : (
              <SyllableQueue
                queue={state.queue}
                currentSyllableIndex={state.currentSyllableIndex}
                currentStrokeIndex={state.currentStrokeIndex}
                morphingDisplayChar={state.morphingDisplayChar}
                errorJamo={state.errorJamo}
                isErrorState={state.isErrorState}
                isSessionCompleted={state.isSessionCompleted}
                setMode={currentStage.sets.setMode ?? 'syllable'}
                fontFamily={APP_FONTS[appFontId].fontFamily}
                stageThemeId={stageThemeId}
                hitKey={stageStrokeKey}
                storyBreak={
                  state.isSetBreakActive
                    ? (() => {
                        const completedSet =
                          state.queue[state.currentSyllableIndex]?.setIndex ?? 1;
                        return {
                          panel: getStoryBreakPanel(
                            currentStory,
                            completedSet,
                            currentStage.sets.totalSets ?? 3,
                          ),
                          completedSetNumber: completedSet,
                          nextSetNumber: completedSet + 1,
                          onContinue: () => {
                            continueNextSet();
                            focusStage();
                          },
                        };
                      })()
                    : undefined
                }
              />
            )}
          </div>

          {/* 하단 중앙: 두벌식 컬러 가상 키보드 (손목 앞 레이어 z-20) */}
          <div
            style={practiceFontStyle}
            className="relative z-20 flex justify-center"
          >
            <VirtualKeyboard
              themeId={keyboardThemeId}
              targetKeyCode={
                state.isHomeCheckinActive || state.isSetBreakActive
                  ? undefined
                  : state.targetKeyCode
              }
              highlightKeyCodes={
                isCheckinPhase || isAwaitSpacePhase
                  ? ['Space']
                  : activeWaveStep
                    ? activeWaveStep.keyCodes
                    : state.isSetBreakActive
                      ? ['Space']
                      : undefined
              }
              highlightHomeBumps={isCheckinPhase}
              shiftPromotedKeyCodes={activeWaveStep?.shiftPromotedKeyCodes}
              waveFingerLabels={
                activeWaveStep
                  ? [
                      ...(activeWaveStep.extraLabels ?? []),
                      {
                        text: activeWaveStep.labelText,
                        color: activeWaveStep.labelColor,
                        keyCodes:
                          activeWaveStep.labelKeyCodes ??
                          activeWaveStep.keyCodes,
                      },
                    ]
                  : isAwaitSpacePhase && currentStage.id === '18'
                    ? [
                        {
                          text: '엄지 ( ␣ 띄어쓰기 )',
                          color: '#C27442',
                          keyCodes: ['Space'],
                        },
                      ]
                    : undefined
              }
              preparedKeyCodes={
                state.isHomeCheckinActive
                  ? isAwaitSpacePhase
                    ? []
                    : stageWaveKeyCodes
                  : preparedKeyCodes
              }
              targetNeedsShift={
                state.isHomeCheckinActive || state.isSetBreakActive
                  ? false
                  : state.targetNeedsShift
              }
              targetShiftSide={
                state.isHomeCheckinActive || state.isSetBreakActive
                  ? undefined
                  : state.targetShiftSide
              }
              allowedKeyCodes={stageAllowedKeyCodes}
              isErrorState={state.isErrorState}
              showBackspaceCoachmark={showBackspaceCoachmark}
            />
            </div>

            {/* 좌우 손가락 가이드 (키보드 뒤 레이어 z-10, 좌우 빈 여백 128px/상단 64px 보정) */}
            <div
              style={{
                width: 1376,
                height: 768,
                left: -128,
                top: -64,
              }}
              className="absolute z-10 pointer-events-none"
            >
              <HandsGuide
                rimLightColor={STAGE_THEMES[stageThemeId].handRimLightColor}
                wedgeAccentColor={STAGE_THEMES[stageThemeId].wedgeAccentColor}
                activeFinger={
                  state.isHomeCheckinActive || state.isSetBreakActive
                    ? undefined
                    : state.activeFinger
                }
                highlightFingers={
                  isCheckinPhase
                    ? HOME_CHECKIN_FINGERS
                    : activeWaveStep
                      ? activeWaveStep.fingers
                      : isAwaitSpacePhase && currentStage.id === '18'
                        ? THUMB_FINGERS
                        : !state.isHomeCheckinActive &&
                            !state.isSetBreakActive &&
                            state.targetNeedsShift &&
                            state.targetShiftSide
                          ? [
                              state.activeFinger,
                              state.targetShiftSide === 'left'
                                ? 'left_pinky'
                                : 'right_pinky',
                            ]
                          : undefined
                }
                preparedFingers={
                  state.isHomeCheckinActive
                    ? isAwaitSpacePhase
                      ? []
                      : stageFingers
                    : preparedFingers
                }
                isErrorShake={state.isErrorShake}
              />
            </div>
          </div>
        </div>

        {/* 1~20단계 통합 완료 모달 + 왕관·타자 도감 모달 */}
        <Stage20CompletionModal
          visible={isEncyclopediaOpen}
          accuracy={0}
          streakMax={0}
          bestAccuracyByStage={activeProfile.bestAccuracyByStage}
          unlockedStageIds={unlockedStageIds}
          crowns={activeProfile.crowns ?? 0}
          initialDashboard
          storyPanel={currentStory.panels[3]}
          needsNamePrompt={
            isSheetConnected && activeProfile.name === '기본 학생'
          }
          onSubmitStudentName={(name) =>
            handleRenameProfile(activeProfile.id, name)
          }
          onAcornLanded={handleAcornLanded}
          onSelectStage={handlePrepareStageFromEncyclopedia}
          onStartRechallengeTrack={handlePrepareRechallengeFromEncyclopedia}
          onClaimCrown={handleClaimCrown}
          onCrownButtonBounce={() => setCrownBounceKey((k) => k + 1)}
          onClose={() => {
            setIsEncyclopediaOpen(false);
            focusStage();
          }}
        />
        <MasteryGateModal
          visible={state.isSessionCompleted && !isEncyclopediaOpen}
          accuracy={state.accuracy}
          streakMax={state.streakMax}
          nextStage={nextStage}
          isRechallengeTrackEnd={isRechallengeTrackEnd}
          isSetJustCompleted={isSetJustCompleted}
          roundNumber={(activeProfile.crowns ?? 0) + 1}
          storyPanel={currentStory.panels[3]}
          needsNamePrompt={
            isSheetConnected && activeProfile.name === '기본 학생'
          }
          onSubmitStudentName={(name) =>
            handleRenameProfile(activeProfile.id, name)
          }
          onAcornLanded={handleAcornLanded}
          onRetry={handleRestart}
          onNextStage={handleGoNextStage}
          onCompleteRechallenge={handleCompleteRechallenge}
        />

        {/* 학생 선택 및 이름 관리 모달 */}
        <ProfileModal
          visible={isProfileOpen}
          progress={progress}
          onSelectProfile={handleSelectProfile}
          onAddProfile={handleAddProfile}
          onRenameProfile={handleRenameProfile}
          onDeleteProfile={handleDeleteProfile}
          onClose={() => {
            setIsProfileOpen(false);
            focusStage();
          }}
        />

        {/* 도토리 상점 모달 (키보드 테마 & 글꼴 & 배경 구입/교체) */}
        <KeyboardThemeModal
          isOpen={isThemeModalOpen}
          selectedThemeId={keyboardThemeId}
          selectedFontId={appFontId}
          selectedStageThemeId={stageThemeId}
          unlockedThemeIds={unlockedThemeIds}
          unlockedFontIds={unlockedFontIds}
          unlockedStageThemeIds={unlockedStageThemeIds}
          acornCount={activeProfile.acorns ?? 0}
          onSelectTheme={handleSelectTheme}
          onSelectFont={handleSelectFont}
          onSelectStageTheme={handleSelectStageTheme}
          onClose={() => {
            setIsThemeModalOpen(false);
            focusStage();
          }}
        />
      </div>
    </main>
  );
}

export default App;

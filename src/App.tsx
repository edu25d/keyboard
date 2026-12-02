import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HandsGuide } from './components/hands/HandsGuide';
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
import { ProfileModal } from './components/stage/ProfileModal';
import { StatsBar } from './components/stage/StatsBar';
import {
  evaluateMasteryGate,
  getNextStage,
  getStageById,
} from './constants/curriculum';
import { type FingerId, KEYBOARD_SSOT } from './constants/keyboardLayout';
import { getStoryForStage } from './constants/stories';
import { type EngineSessionState } from './engine/TypingEngine';
import { useTypingEngine } from './hooks/useTypingEngine';
import {
  addStudentProfile,
  getActiveProfile,
  loadProgress,
  markBackspaceTipSeen,
  recordStageResult,
  saveProgress,
  setActiveProfile,
  type UserProgressV1,
} from './storage/progressStorage';
import { soundSynth } from './utils/soundSynth';

const HOME_CHECKIN_FINGERS: readonly FingerId[] = ['left_index', 'right_index'];
const WAVE_FINGER_ORDER: readonly FingerId[] = [
  'left_index',
  'left_middle',
  'left_ring',
  'left_pinky',
  'right_index',
  'right_middle',
  'right_ring',
  'right_pinky',
];

const WAVE_ACTIVE_MS = 850;
const WAVE_GAP_MS = 240;
const CONVERGE_REST_MS = 500;

const WAVE_FINGER_LABEL_META: Partial<
  Record<FingerId, { text: string; color: string }>
> = {
  left_index: { text: '왼손 검지', color: '#E85D3F' },
  left_middle: { text: '왼손 중지', color: '#C98A00' },
  left_ring: { text: '왼손 약지', color: '#2E9E63' },
  left_pinky: { text: '왼손 새끼', color: '#2B82E0' },
  right_index: { text: '오른손 검지', color: '#E85D3F' },
  right_middle: { text: '오른손 중지', color: '#C98A00' },
  right_ring: { text: '오른손 약지', color: '#2E9E63' },
  right_pinky: { text: '오른손 새끼', color: '#2B82E0' },
};

interface WaveStep {
  finger: FingerId;
  keyCodes: string[];
}

function buildStageWaveSteps(allowedCodes: ReadonlySet<string>): WaveStep[] {
  const byFinger = new Map<FingerId, string[]>();
  for (const code of allowedCodes) {
    if (
      code === 'Backspace' ||
      code === 'Enter' ||
      code === 'Space' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      continue;
    }
    const cfg = KEYBOARD_SSOT[code];
    if (!cfg) continue;
    const list = byFinger.get(cfg.finger) ?? [];
    list.push(code);
    byFinger.set(cfg.finger, list);
  }

  const steps: WaveStep[] = [];
  for (const finger of WAVE_FINGER_ORDER) {
    const keyCodes = byFinger.get(finger);
    if (keyCodes && keyCodes.length > 0) {
      steps.push({ finger, keyCodes });
    }
  }
  return steps;
}

export function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isMuted, setIsMuted] = useState(() => soundSynth.isMuted());
  const [progress, setProgress] = useState<UserProgressV1>(() => loadProgress());
  const [currentStageId, setCurrentStageId] = useState('1');
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const activeProfile = useMemo(() => getActiveProfile(progress), [progress]);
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

  const currentStage = useMemo(
    () => getStageById(currentStageId),
    [currentStageId],
  );
  const nextStage = useMemo(
    () => getNextStage(currentStageId),
    [currentStageId],
  );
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

  const handleSessionComplete = useCallback(
    (finalState: EngineSessionState) => {
      const evaluation = evaluateMasteryGate(finalState.accuracy);
      const reward = calculateAcornReward(
        finalState.accuracy,
        finalState.streakMax,
        evaluation.passed,
      );
      const upcoming = getNextStage(finalState.stageId);
      setPendingHarvestAcorns(reward.total);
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
    [],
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

  const waveSteps = useMemo(
    () => buildStageWaveSteps(stageAllowedKeyCodes),
    [stageAllowedKeyCodes],
  );
  const [startPhase, setStartPhase] = useState<StartGuidePhase>('checkin');
  const [waveStepIndex, setWaveStepIndex] = useState(-1);
  const [isWaveGap, setIsWaveGap] = useState(false);

  // 스테이지 진입 또는 재시작 시 항상 1단계(ㄹ·ㅓ 자세 잡기)로 초기화
  useEffect(() => {
    if (state.isHomeCheckinActive) {
      setStartPhase('checkin');
      setWaveStepIndex(-1);
      setIsWaveGap(false);
    }
  }, [state.isHomeCheckinActive, currentStageId]);

  // 2단계(웨이브: 850ms 강조 + 240ms 휴지) -> 500ms 전환 휴지기 -> 3단계 본 연습 진입
  useEffect(() => {
    if (!state.isHomeCheckinActive || startPhase === 'checkin') {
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
        soundSynth.playFingerNote(waveSteps[0].finger);
        return;
      }

      if (!isWaveGap) {
        const timer = window.setTimeout(() => {
          if (waveStepIndex + 1 >= waveSteps.length) {
            setStartPhase('converge');
            setWaveStepIndex(-1);
            setIsWaveGap(false);
          } else {
            setIsWaveGap(true);
          }
        }, WAVE_ACTIVE_MS);
        return () => window.clearTimeout(timer);
      }

      const gapTimer = window.setTimeout(() => {
        const nextIdx = waveStepIndex + 1;
        setWaveStepIndex(nextIdx);
        setIsWaveGap(false);
        if (waveSteps[nextIdx]) {
          soundSynth.playFingerNote(waveSteps[nextIdx].finger);
        }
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
    skipHomeCheckin,
  ]);

  const isCheckinPhase = state.isHomeCheckinActive && startPhase === 'checkin';
  const isWaveActive =
    state.isHomeCheckinActive &&
    startPhase === 'wave' &&
    !isWaveGap &&
    waveStepIndex >= 0;
  const activeWaveStep = isWaveActive ? waveSteps[waveStepIndex] : undefined;
  const activeWaveLabelMeta = activeWaveStep
    ? WAVE_FINGER_LABEL_META[activeWaveStep.finger]
    : undefined;
  const stageFingers = useMemo(
    () => waveSteps.map((s) => s.finger),
    [waveSteps],
  );
  const stageWaveKeyCodes = useMemo(
    () => waveSteps.flatMap((s) => s.keyCodes),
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
    setPendingHarvestAcorns(0);
    restartSession();
    focusStage();
  };

  const handleSelectStage = (stageId: string) => {
    if (!unlockedStageIds.has(stageId)) return;
    setPendingHarvestAcorns(0);
    setCurrentStageId(stageId);
    focusStage();
  };

  const handleGoNextStage = () => {
    if (!nextStage) return;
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

  const handleImportProgress = (restored: UserProgressV1) => {
    setProgress(restored);
    const profile = getActiveProfile(restored);
    setCurrentStageId(profile.unlockedStageIds[0] ?? '1');
  };

  return (
    <main className="h-dvh w-full overflow-hidden bg-amber-50/40 flex items-center justify-center p-2">
      {/* 1376 x 768 (16:9) 일체형 반응형 스테이지: 일반 창에서도 세로 스크롤 없이 뷰포트 맞춤 */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (isProfileOpen) return;
          if (state.isHomeCheckinActive && e.code === 'Space') {
            e.preventDefault();
            if (e.repeat) return;
            if (startPhase === 'checkin') {
              soundSynth.playCheckinConfirm();
              setStartPhase('wave');
            }
            return;
          }
          handleContainerKeyDown(e);
        }}
        onClick={() => {
          if (!isProfileOpen) focusStage();
        }}
        style={{
          width: 'min(100%, calc((100dvh - 16px) * 1376 / 768), 1376px)',
        }}
        className="relative aspect-[1376/768] flex flex-col rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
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
            pouchBounceKey={pouchBounceKey}
            studentName={activeProfile.name}
            queue={state.queue}
            currentIndex={state.currentSyllableIndex}
            totalCount={state.queue.length}
            isSessionCompleted={state.isSessionCompleted}
            isMuted={isMuted}
            onSelectStage={handleSelectStage}
            onOpenProfiles={() => setIsProfileOpen(true)}
            onToggleMute={handleToggleMute}
            onRestart={handleRestart}
          />
        </div>

        {/* 메인 스테이지 영역: 좌우 손 가이드(z-10) 위 중앙 배너/큐/키보드(z-20) */}
        <div className="relative flex-1 flex flex-col items-center justify-evenly py-1.5 px-6">
          {/* Caps Lock 경고 배너 (고정 높이 슬롯 + absolute 오버레이로 레이아웃 시프트 방지) */}
          <div className="relative z-30 w-full h-9 shrink-0 flex items-center justify-center pointer-events-none">
            <div className="absolute top-0 inset-x-0 flex flex-col items-center gap-1">
              <CapsLockBanner visible={state.isCapsLocked} />
            </div>
          </div>

          {/* 상단 중앙: 홈 체크인 또는 큐(세트 전환 시 스토리 카드로 전환) */}
          <div className="relative z-20 flex items-center justify-center">
            {state.isHomeCheckinActive ? (
              <HomeCheckinOverlay
                visible={state.isHomeCheckinActive}
                storyPanel={currentStory.panels[0]}
                phase={startPhase}
                waveFingers={stageFingers}
                activeWaveFinger={activeWaveStep?.finger}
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
                storyBreak={
                  state.isSetBreakActive
                    ? (() => {
                        const completedSet =
                          state.queue[state.currentSyllableIndex]?.setIndex ?? 1;
                        const panelIndex = Math.min(
                          completedSet,
                          currentStory.panels.length - 1,
                        );
                        return {
                          panel:
                            currentStory.panels[panelIndex] ??
                            currentStory.panels[1],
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
          <div className="relative z-20 flex justify-center">
            <VirtualKeyboard
              targetKeyCode={
                state.isHomeCheckinActive || state.isSetBreakActive
                  ? undefined
                  : state.targetKeyCode
              }
              highlightKeyCodes={
                isCheckinPhase
                  ? ['Space']
                  : activeWaveStep
                    ? activeWaveStep.keyCodes
                    : state.isSetBreakActive
                      ? ['Space']
                      : undefined
              }
              highlightHomeBumps={isCheckinPhase}
              waveFingerLabel={
                activeWaveStep && activeWaveLabelMeta
                  ? {
                      text: activeWaveLabelMeta.text,
                      color: activeWaveLabelMeta.color,
                      keyCodes: activeWaveStep.keyCodes,
                    }
                  : undefined
              }
              preparedKeyCodes={
                state.isHomeCheckinActive ? stageWaveKeyCodes : preparedKeyCodes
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
        </div>

        {/* 좌우 손가락 가이드 (키보드 뒤 레이어 z-10) */}
        <div className="absolute inset-0 z-10 pointer-events-none">
          <HandsGuide
            activeFinger={
              activeWaveStep
                ? activeWaveStep.finger
                : state.isHomeCheckinActive || state.isSetBreakActive
                  ? undefined
                  : state.activeFinger
            }
            highlightFingers={
              isCheckinPhase
                ? HOME_CHECKIN_FINGERS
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
              state.isHomeCheckinActive ? stageFingers : preparedFingers
            }
            isErrorShake={state.isErrorShake}
          />
        </div>

        {/* 95% 숙련 게이트 모달 */}
        <MasteryGateModal
          visible={state.isSessionCompleted}
          accuracy={state.accuracy}
          streakMax={state.streakMax}
          nextStage={nextStage}
          storyPanel={currentStory.panels[3]}
          onAcornLanded={handleAcornLanded}
          onRetry={handleRestart}
          onNextStage={handleGoNextStage}
        />

        {/* 학생 선택 및 JSON 백업 모달 */}
        <ProfileModal
          visible={isProfileOpen}
          progress={progress}
          onSelectProfile={handleSelectProfile}
          onAddProfile={handleAddProfile}
          onImportProgress={handleImportProgress}
          onClose={() => {
            setIsProfileOpen(false);
            focusStage();
          }}
        />
      </div>
    </main>
  );
}

export default App;

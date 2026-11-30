import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HandsGuide } from './components/hands/HandsGuide';
import { VirtualKeyboard } from './components/keyboard/VirtualKeyboard';
import { SyllableQueue } from './components/queue/SyllableQueue';
import { CapsLockBanner } from './components/stage/CapsLockBanner';
import { HomeCheckinOverlay } from './components/stage/HomeCheckinOverlay';
import { MasteryGateModal } from './components/stage/MasteryGateModal';
import { ProfileModal } from './components/stage/ProfileModal';
import { StageSelector } from './components/stage/StageSelector';
import { StatsBar } from './components/stage/StatsBar';
import {
  evaluateMasteryGate,
  getNextStage,
  getStageById,
} from './constants/curriculum';
import { type FingerId } from './constants/keyboardLayout';
import { type EngineSessionState } from './engine/TypingEngine';
import { useTypingEngine } from './hooks/useTypingEngine';
import {
  addStudentProfile,
  getActiveProfile,
  loadProgress,
  recordStageResult,
  saveProgress,
  setActiveProfile,
  type UserProgressV1,
} from './storage/progressStorage';
import { soundSynth } from './utils/soundSynth';

const HOME_CHECKIN_FINGERS: readonly FingerId[] = ['left_index', 'right_index'];
const HOME_CHECKIN_KEYS = ['KeyF', 'KeyJ'] as const;

export function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isMuted, setIsMuted] = useState(() => soundSynth.isMuted());
  const [progress, setProgress] = useState<UserProgressV1>(() => loadProgress());
  const [currentStageId, setCurrentStageId] = useState('1-A');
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

  const handleSessionComplete = useCallback(
    (finalState: EngineSessionState) => {
      const evaluation = evaluateMasteryGate(finalState.accuracy);
      const upcoming = getNextStage(finalState.stageId);
      setProgress((prev) =>
        recordStageResult(
          prev,
          finalState.stageId,
          finalState.accuracy,
          evaluation.passed,
          upcoming?.id,
        ),
      );
    },
    [],
  );

  const {
    state,
    checkinRemainingSec,
    handleContainerKeyDown,
    skipHomeCheckin,
    restartSession,
  } = useTypingEngine({
    stageId: currentStage.id,
    correctionMode: currentStage.correctionMode,
    syllablePool: currentStage.syllablePool,
    enableHomeCheckin: true,
    onSessionComplete: handleSessionComplete,
  });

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
    restartSession();
    focusStage();
  };

  const handleStartNow = () => {
    skipHomeCheckin();
    focusStage();
  };

  const handleSelectStage = (stageId: string) => {
    if (!unlockedStageIds.has(stageId)) return;
    setCurrentStageId(stageId);
    focusStage();
  };

  const handleGoNextStage = () => {
    if (!nextStage) return;
    setCurrentStageId(nextStage.id);
    focusStage();
  };

  const handleSelectProfile = (profileId: string) => {
    setProgress((prev) => {
      const next = setActiveProfile(prev, profileId);
      const profile = getActiveProfile(next);
      if (!profile.unlockedStageIds.includes(currentStageId)) {
        setCurrentStageId(profile.unlockedStageIds[0] ?? '1-A');
      }
      return next;
    });
    setIsProfileOpen(false);
    focusStage();
  };

  const handleAddProfile = (name: string) => {
    setProgress((prev) => addStudentProfile(prev, name));
    setCurrentStageId('1-A');
  };

  const handleImportProgress = (restored: UserProgressV1) => {
    setProgress(restored);
    const profile = getActiveProfile(restored);
    setCurrentStageId(profile.unlockedStageIds[0] ?? '1-A');
  };

  return (
    <main className="min-h-screen w-full bg-amber-50/40 flex items-center justify-center p-2 sm:p-4">
      {/* 1376 x 768 (16:9) 일체형 반응형 스테이지: tabIndex={0} 전역 키다운 리스너 */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (isProfileOpen) return;
          handleContainerKeyDown(e);
        }}
        onClick={() => {
          if (!isProfileOpen) focusStage();
        }}
        className="relative w-full max-w-[1376px] aspect-[1376/768] rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
        aria-label="꼬마 타자 연습 스테이지"
      >
        {/* 상단 진행 바 및 스테이지 선택기 */}
        <div className="relative z-30">
          <StatsBar
            stageTitle={currentStage.title}
            studentName={activeProfile.name}
            currentIndex={state.currentSyllableIndex}
            totalCount={state.queue.length}
            accuracy={state.accuracy}
            streak={state.streak}
            isMuted={isMuted}
            onOpenProfiles={() => setIsProfileOpen(true)}
            onToggleMute={handleToggleMute}
            onRestart={handleRestart}
          />
          <StageSelector
            currentStageId={currentStage.id}
            unlockedStageIds={unlockedStageIds}
            clearedStageIds={clearedStageIds}
            onSelectStage={handleSelectStage}
          />
        </div>

        {/* Caps Lock 경고 배너 & Stage 3 지우개 안내 */}
        <div className="absolute inset-x-0 top-[13%] z-30 flex flex-col items-center gap-1.5 pointer-events-none">
          <CapsLockBanner visible={state.isCapsLocked} />
          {!state.isHomeCheckinActive &&
            currentStage.backspaceOnboarding &&
            state.isErrorState && (
              <div className="px-4 py-1.5 rounded-xl bg-rose-100 border-2 border-rose-400 text-rose-900 text-xs sm:text-sm font-bold shadow-md">
                {currentStage.backspaceOnboarding}
              </div>
            )}
        </div>

        {/* 5초 F/J 홈 포지션 체크인 온보딩 팝업 */}
        <HomeCheckinOverlay
          visible={state.isHomeCheckinActive}
          remainingSec={checkinRemainingSec}
          onStartNow={handleStartNow}
        />

        {/* 상단 글자 칩 큐 */}
        <div className="absolute inset-x-0 top-[18%] z-10 flex justify-center">
          <SyllableQueue
            queue={state.queue}
            currentSyllableIndex={state.currentSyllableIndex}
            currentStrokeIndex={state.currentStrokeIndex}
            morphingDisplayChar={state.morphingDisplayChar}
            isErrorState={state.isErrorState}
            isSessionCompleted={state.isSessionCompleted}
          />
        </div>

        {/* 하단 두벌식 컬러 가상 키보드 */}
        <div className="absolute inset-x-0 bottom-[5%] z-10 flex justify-center">
          <VirtualKeyboard
            targetKeyCode={
              state.isHomeCheckinActive ? undefined : state.targetKeyCode
            }
            highlightKeyCodes={
              state.isHomeCheckinActive ? HOME_CHECKIN_KEYS : undefined
            }
            targetNeedsShift={state.targetNeedsShift}
            allowedKeyCodes={stageAllowedKeyCodes}
            isErrorState={state.isErrorState}
          />
        </div>

        {/* 좌우 손가락 가이드 (1376x768 시안 3-3 원본 오버레이) */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          <HandsGuide
            activeFinger={
              state.isHomeCheckinActive ? undefined : state.activeFinger
            }
            highlightFingers={
              state.isHomeCheckinActive ? HOME_CHECKIN_FINGERS : undefined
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

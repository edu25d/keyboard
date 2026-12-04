import { useCallback, useEffect, useMemo, useState } from 'react';
import { type StartGuidePhase } from '../components/stage/HomeCheckinOverlay';
import { type StageKind } from '../constants/curriculum';
import {
  buildStageWaveSteps,
  CONVERGE_REST_MS,
  WAVE_ACTIVE_MS,
  WAVE_GAP_MS,
  type WaveStep,
} from '../constants/waveGuide';
import { soundSynth } from '../utils/soundSynth';

export interface UseWaveGuideRunnerParams {
  stageId: string;
  stageKind: StageKind;
  stageAllowedKeyCodes: ReadonlySet<string>;
  isHomeCheckinActive: boolean;
  skipHomeCheckin: () => void;
}

export function useWaveGuideRunner({
  stageId,
  stageKind,
  stageAllowedKeyCodes,
  isHomeCheckinActive,
  skipHomeCheckin,
}: UseWaveGuideRunnerParams) {
  const waveSteps = useMemo(
    () => buildStageWaveSteps(stageId, stageKind, stageAllowedKeyCodes),
    [stageId, stageKind, stageAllowedKeyCodes],
  );
  const requiresSpaceConfirmAfterGuide = stageId === '18' || stageId === '19';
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
    if (isHomeCheckinActive) {
      setStartPhase('checkin');
      setWaveStepIndex(-1);
      setIsWaveGap(false);
    }
  }, [isHomeCheckinActive, stageId]);

  // 2단계(웨이브) -> 18·19단계는 Space 대기, 그 외는 500ms 전환 휴지기 후 본 연습 진입
  useEffect(() => {
    if (
      !isHomeCheckinActive ||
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
              if (stageId === '18') {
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
    isHomeCheckinActive,
    startPhase,
    waveStepIndex,
    isWaveGap,
    waveSteps,
    requiresSpaceConfirmAfterGuide,
    stageId,
    playWaveStepSound,
    skipHomeCheckin,
  ]);

  const isCheckinPhase = isHomeCheckinActive && startPhase === 'checkin';
  const isAwaitSpacePhase = isHomeCheckinActive && startPhase === 'awaitSpace';
  const isWaveActive =
    isHomeCheckinActive &&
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

  return {
    waveSteps,
    startPhase,
    setStartPhase,
    isCheckinPhase,
    isAwaitSpacePhase,
    isWaveActive,
    activeWaveStep,
    stageFingers,
    stageWaveKeyCodes,
  };
}

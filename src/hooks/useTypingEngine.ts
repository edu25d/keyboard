import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type CorrectionMode,
  type EngineSessionState,
  type StageSetsConfig,
  TypingEngine,
} from '../engine/TypingEngine';

export interface UseTypingEngineOptions {
  stageId: string;
  correctionMode: CorrectionMode;
  syllablePool: readonly string[];
  sets?: StageSetsConfig;
  enableHomeCheckin?: boolean;
  onSessionComplete?: (state: EngineSessionState) => void;
}

export function useTypingEngine({
  stageId,
  correctionMode,
  syllablePool,
  sets,
  enableHomeCheckin = true,
  onSessionComplete,
}: UseTypingEngineOptions) {
  const [sessionNonce, setSessionNonce] = useState(0);

  const engine = useMemo(
    () =>
      new TypingEngine({
        stageId,
        correctionMode,
        syllablePool,
        sets,
        isHomeCheckinActive: enableHomeCheckin,
        enableSetBreaks: true,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stageId, correctionMode, syllablePool, sets, enableHomeCheckin, sessionNonce],
  );

  const [state, setState] = useState<EngineSessionState>(() => engine.getState());
  const shakeTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onSessionComplete);
  onCompleteRef.current = onSessionComplete;

  useEffect(() => {
    setState(engine.getState());

    const unsubState = engine.subscribe((next) => {
      setState(next);
    });

    const unsubEvents = engine.onEvent((event) => {
      if (event.type === 'miss') {
        if (shakeTimerRef.current !== null) {
          window.clearTimeout(shakeTimerRef.current);
        }
        shakeTimerRef.current = window.setTimeout(() => {
          engine.clearErrorShake();
          shakeTimerRef.current = null;
        }, 320);
      } else if (event.type === 'session_complete') {
        onCompleteRef.current?.(engine.getState());
      }
    });

    return () => {
      unsubState();
      unsubEvents();
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = null;
      }
    };
  }, [engine]);

  const handleContainerKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      // 브라우저 기본 IME 조합창 및 스크롤(Space 등) 원천 차단
      if (
        e.code.startsWith('Key') ||
        e.code.startsWith('Digit') ||
        e.code === 'Space' ||
        e.code === 'Backspace' ||
        e.code === 'Minus' ||
        e.code === 'Equal' ||
        e.code === 'Semicolon' ||
        e.code === 'Quote' ||
        e.code === 'BracketLeft' ||
        e.code === 'BracketRight' ||
        e.code === 'Backslash' ||
        e.code === 'Enter' ||
        e.code === 'Comma' ||
        e.code === 'Period' ||
        e.code === 'Slash'
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      const capsLock =
        typeof e.getModifierState === 'function'
          ? e.getModifierState('CapsLock')
          : false;

      engine.handleKeyDown({
        code: e.code,
        key: e.key,
        shiftKey: e.shiftKey,
        capsLock,
      });
    },
    [engine],
  );

  const skipHomeCheckin = useCallback(() => {
    engine.completeHomeCheckin();
  }, [engine]);

  const continueNextSet = useCallback(() => {
    engine.completeSetBreak();
  }, [engine]);

  const restartSession = useCallback(() => {
    setSessionNonce((n) => n + 1);
  }, []);

  return {
    state,
    handleContainerKeyDown,
    skipHomeCheckin,
    continueNextSet,
    restartSession,
  };
}

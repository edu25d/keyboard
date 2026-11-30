import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type CorrectionMode,
  type EngineSessionState,
  TypingEngine,
} from '../engine/TypingEngine';

export interface UseTypingEngineOptions {
  stageId: string;
  correctionMode: CorrectionMode;
  syllablePool: readonly string[];
  enableHomeCheckin?: boolean;
  onSessionComplete?: (state: EngineSessionState) => void;
}

const HOME_CHECKIN_SECONDS = 5;

export function useTypingEngine({
  stageId,
  correctionMode,
  syllablePool,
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
        isHomeCheckinActive: enableHomeCheckin,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stageId, correctionMode, syllablePool, enableHomeCheckin, sessionNonce],
  );

  const [state, setState] = useState<EngineSessionState>(() => engine.getState());
  const [checkinRemainingSec, setCheckinRemainingSec] = useState(
    enableHomeCheckin ? HOME_CHECKIN_SECONDS : 0,
  );
  const shakeTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onSessionComplete);
  onCompleteRef.current = onSessionComplete;

  useEffect(() => {
    setState(engine.getState());
    setCheckinRemainingSec(enableHomeCheckin ? HOME_CHECKIN_SECONDS : 0);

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
  }, [engine, enableHomeCheckin]);

  // 5초 F/J 홈 포지션 체크인 카운트다운
  useEffect(() => {
    if (!state.isHomeCheckinActive) {
      setCheckinRemainingSec(0);
      return;
    }

    const timer = window.setInterval(() => {
      setCheckinRemainingSec((prev) => {
        if (prev <= 1) {
          engine.completeHomeCheckin();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [engine, state.isHomeCheckinActive]);

  const allowedKeyCodes = useMemo(() => {
    const codes = new Set<string>();
    for (const item of state.queue) {
      for (const code of item.keyCodes) {
        codes.add(code);
      }
    }
    if (correctionMode === 'backspace') {
      codes.add('Backspace');
    }
    return codes;
  }, [state.queue, correctionMode]);

  const handleContainerKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      // 브라우저 기본 IME 조합창 및 스크롤(Space 등) 원천 차단
      if (
        e.code.startsWith('Key') ||
        e.code === 'Space' ||
        e.code === 'Backspace' ||
        e.code === 'Semicolon' ||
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
        shiftKey: e.shiftKey,
        capsLock,
      });
    },
    [engine],
  );

  const skipHomeCheckin = useCallback(() => {
    engine.completeHomeCheckin();
  }, [engine]);

  const restartSession = useCallback(() => {
    setSessionNonce((n) => n + 1);
  }, []);

  return {
    state,
    checkinRemainingSec,
    allowedKeyCodes,
    handleContainerKeyDown,
    skipHomeCheckin,
    restartSession,
  };
}

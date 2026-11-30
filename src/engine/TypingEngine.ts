import {
  type FingerId,
  getKeyLookupByJamo,
  KEYBOARD_SSOT,
} from '../constants/keyboardLayout';
import { decomposeText, getMorphingDisplayChar } from '../utils/hangul';
import { type SoundPlayer, soundSynth } from '../utils/soundSynth';

export type CorrectionMode = 'guard' | 'backspace';

export interface SyllableTarget {
  id: string;
  char: string;
  jamos: string[];
  keyCodes: string[];
  needsShift: boolean[];
  completed: boolean;
}

export interface EngineSessionState {
  stageId: string;
  correctionMode: CorrectionMode;
  queue: SyllableTarget[];
  currentSyllableIndex: number;
  currentStrokeIndex: number;

  // 화면 피드백 상태
  morphingDisplayChar: string;
  activeFinger: FingerId;
  targetKeyCode: string;
  targetNeedsShift: boolean;
  isErrorState: boolean;
  isErrorShake: boolean;
  isCapsLocked: boolean;
  isHomeCheckinActive: boolean;
  isSessionCompleted: boolean;

  // 세션 지표
  totalKeystrokes: number;
  correctKeystrokes: number;
  streak: number;
  streakMax: number;
  accuracy: number;
}

export type TypingEngineEvent =
  | { type: 'hit'; syllableIndex: number; strokeIndex: number; jamo: string }
  | { type: 'syllable_complete'; syllableIndex: number; char: string }
  | {
      type: 'miss';
      syllableIndex: number;
      strokeIndex: number;
      expectedCode: string;
      receivedCode: string;
      mode: CorrectionMode;
    }
  | { type: 'backspace_cleared'; syllableIndex: number; strokeIndex: number }
  | {
      type: 'session_complete';
      accuracy: number;
      streakMax: number;
      totalKeystrokes: number;
      correctKeystrokes: number;
    };

export interface TypingEngineConfig {
  stageId: string;
  correctionMode: CorrectionMode;
  syllablePool: readonly string[];
  isHomeCheckinActive?: boolean;
  totalCount?: number;
  fixedCount?: number;
  rng?: () => number;
  sound?: SoundPlayer;
}

export interface KeyInput {
  code: string;
  shiftKey?: boolean;
  capsLock?: boolean;
}

const IGNORED_KEY_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'CapsLock',
  'Tab',
  'Escape',
]);

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createSyllableTarget(char: string, index: number): SyllableTarget {
  const jamos = decomposeText(char);
  const keyCodes: string[] = [];
  const needsShift: boolean[] = [];

  for (const jamo of jamos) {
    const lookup = getKeyLookupByJamo(jamo);
    if (!lookup) {
      throw new Error(`Unsupported jamo "${jamo}" in syllable "${char}"`);
    }
    keyCodes.push(lookup.config.code);
    needsShift.push(lookup.needsShift);
  }

  return {
    id: `${index}-${char}`,
    char,
    jamos,
    keyCodes,
    needsShift,
    completed: false,
  };
}

/**
 * 1세션 10글자 출제 큐를 생성합니다.
 * 전반 4개는 학습용 고정 순서, 후반 6개는 셔플된 인출 테스트 순서로 구성됩니다.
 */
export function buildSessionQueue(
  pool: readonly string[],
  options?: {
    totalCount?: number;
    fixedCount?: number;
    rng?: () => number;
  },
): SyllableTarget[] {
  if (pool.length === 0) {
    throw new Error('syllablePool must not be empty');
  }

  const totalCount = options?.totalCount ?? 10;
  const fixedCount = Math.min(options?.fixedCount ?? 4, totalCount);
  const rng = options?.rng ?? Math.random;

  const selected: string[] = [];

  for (let i = 0; i < fixedCount; i++) {
    selected.push(pool[i % pool.length]);
  }

  const remaining = totalCount - fixedCount;
  if (remaining > 0) {
    const shuffledPool: string[] = [];
    while (shuffledPool.length < remaining) {
      shuffledPool.push(...shuffleWithRng(pool, rng));
    }
    selected.push(...shuffledPool.slice(0, remaining));
  }

  return selected.map((char, idx) => createSyllableTarget(char, idx));
}

export class TypingEngine {
  private state: EngineSessionState;
  private readonly sound: SoundPlayer;
  private readonly stateListeners = new Set<(state: EngineSessionState) => void>();
  private readonly eventListeners = new Set<(event: TypingEngineEvent) => void>();

  constructor(config: TypingEngineConfig) {
    this.sound = config.sound ?? soundSynth;
    const queue = buildSessionQueue(config.syllablePool, {
      totalCount: config.totalCount,
      fixedCount: config.fixedCount,
      rng: config.rng,
    });

    const firstKeyCode = queue[0]?.keyCodes[0] ?? 'KeyF';
    const firstNeedsShift = queue[0]?.needsShift[0] ?? false;
    const firstFinger = KEYBOARD_SSOT[firstKeyCode]?.finger ?? 'left_index';

    this.state = {
      stageId: config.stageId,
      correctionMode: config.correctionMode,
      queue,
      currentSyllableIndex: 0,
      currentStrokeIndex: 0,
      morphingDisplayChar: '',
      activeFinger: firstFinger,
      targetKeyCode: firstKeyCode,
      targetNeedsShift: firstNeedsShift,
      isErrorState: false,
      isErrorShake: false,
      isCapsLocked: false,
      isHomeCheckinActive: config.isHomeCheckinActive ?? false,
      isSessionCompleted: false,
      totalKeystrokes: 0,
      correctKeystrokes: 0,
      streak: 0,
      streakMax: 0,
      accuracy: 100,
    };
  }

  public getState(): EngineSessionState {
    return {
      ...this.state,
      queue: this.state.queue.map((item) => ({ ...item })),
    };
  }

  public subscribe(listener: (state: EngineSessionState) => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public onEvent(listener: (event: TypingEngineEvent) => void): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public completeHomeCheckin(): void {
    if (!this.state.isHomeCheckinActive) return;
    this.state.isHomeCheckinActive = false;
    this.notifyState();
  }

  public clearErrorShake(): void {
    if (!this.state.isErrorShake) return;
    this.state.isErrorShake = false;
    this.notifyState();
  }

  public handleKeyDown(input: KeyInput): void {
    const capsChanged =
      input.capsLock !== undefined &&
      input.capsLock !== this.state.isCapsLocked;
    if (input.capsLock !== undefined) {
      this.state.isCapsLocked = input.capsLock;
    }

    if (IGNORED_KEY_CODES.has(input.code)) {
      if (capsChanged) this.notifyState();
      return;
    }

    if (this.state.isHomeCheckinActive) {
      if (input.code === 'Space') {
        this.completeHomeCheckin();
      } else if (capsChanged) {
        this.notifyState();
      }
      return;
    }

    if (this.state.isSessionCompleted) {
      if (capsChanged) this.notifyState();
      return;
    }

    const currentTarget = this.state.queue[this.state.currentSyllableIndex];
    if (!currentTarget) return;

    // Stage 3~5 자율 교정 모드: 오타 상태에서 Backspace 입력 대기
    if (this.state.correctionMode === 'backspace' && this.state.isErrorState) {
      if (input.code === 'Backspace') {
        this.state.isErrorState = false;
        this.state.isErrorShake = false;
        this.syncTargetGuides();
        this.sound.playHit();
        this.emitEvent({
          type: 'backspace_cleared',
          syllableIndex: this.state.currentSyllableIndex,
          strokeIndex: this.state.currentStrokeIndex,
        });
        this.notifyState();
      } else {
        this.state.isErrorShake = true;
        this.sound.playMiss();
        this.notifyState();
      }
      return;
    }

    const expectedCode = currentTarget.keyCodes[this.state.currentStrokeIndex];
    const expectedShift = currentTarget.needsShift[this.state.currentStrokeIndex];
    const isMatch =
      input.code === expectedCode &&
      Boolean(input.shiftKey) === expectedShift;

    this.state.totalKeystrokes += 1;

    if (isMatch) {
      this.state.correctKeystrokes += 1;
      this.state.streak += 1;
      this.state.streakMax = Math.max(this.state.streakMax, this.state.streak);
      this.state.isErrorShake = false;
      this.state.accuracy = this.computeAccuracy();

      const completedStrokeIndex = this.state.currentStrokeIndex;
      const typedJamo = currentTarget.jamos[completedStrokeIndex];
      this.state.currentStrokeIndex += 1;

      if (this.state.currentStrokeIndex >= currentTarget.jamos.length) {
        currentTarget.completed = true;
        const completedSyllableIdx = this.state.currentSyllableIndex;

        this.sound.playComplete();
        this.emitEvent({
          type: 'syllable_complete',
          syllableIndex: completedSyllableIdx,
          char: currentTarget.char,
        });

        this.state.currentSyllableIndex += 1;
        this.state.currentStrokeIndex = 0;

        if (this.state.currentSyllableIndex >= this.state.queue.length) {
          this.state.isSessionCompleted = true;
          this.state.morphingDisplayChar = currentTarget.char;
          this.sound.playStamp();
          this.emitEvent({
            type: 'session_complete',
            accuracy: this.state.accuracy,
            streakMax: this.state.streakMax,
            totalKeystrokes: this.state.totalKeystrokes,
            correctKeystrokes: this.state.correctKeystrokes,
          });
        } else {
          this.state.morphingDisplayChar = '';
          this.syncTargetGuides();
        }
      } else {
        this.state.morphingDisplayChar = getMorphingDisplayChar(
          currentTarget.char,
          this.state.currentStrokeIndex,
        );
        this.syncTargetGuides();
        this.sound.playHit();
        this.emitEvent({
          type: 'hit',
          syllableIndex: this.state.currentSyllableIndex,
          strokeIndex: completedStrokeIndex,
          jamo: typedJamo,
        });
      }

      this.notifyState();
      return;
    }

    // 오타 처리
    this.state.streak = 0;
    this.state.isErrorShake = true;
    this.state.accuracy = this.computeAccuracy();
    this.sound.playMiss();

    if (this.state.correctionMode === 'backspace') {
      this.state.isErrorState = true;
      this.state.activeFinger = KEYBOARD_SSOT.Backspace.finger;
      this.state.targetKeyCode = 'Backspace';
      this.state.targetNeedsShift = false;
    }

    this.emitEvent({
      type: 'miss',
      syllableIndex: this.state.currentSyllableIndex,
      strokeIndex: this.state.currentStrokeIndex,
      expectedCode,
      receivedCode: input.code,
      mode: this.state.correctionMode,
    });
    this.notifyState();
  }

  private syncTargetGuides(): void {
    const target = this.state.queue[this.state.currentSyllableIndex];
    if (!target) return;

    const code = target.keyCodes[this.state.currentStrokeIndex];
    const needsShift = target.needsShift[this.state.currentStrokeIndex];
    const keyConfig = KEYBOARD_SSOT[code];

    this.state.targetKeyCode = code;
    this.state.targetNeedsShift = needsShift;
    this.state.activeFinger = keyConfig?.finger ?? 'left_index';
  }

  private computeAccuracy(): number {
    if (this.state.totalKeystrokes === 0) return 100;
    return Math.round(
      (this.state.correctKeystrokes / this.state.totalKeystrokes) * 100,
    );
  }

  private notifyState(): void {
    const snapshot = this.getState();
    for (const listener of this.stateListeners) {
      listener(snapshot);
    }
  }

  private emitEvent(event: TypingEngineEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }
}

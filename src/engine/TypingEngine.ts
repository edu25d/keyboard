import {
  type FingerId,
  getKeyLookupByJamo,
  KEYBOARD_SSOT,
} from '../constants/keyboardLayout';
import { decomposeText, getMorphingDisplayChar } from '../utils/hangul';
import { type SoundPlayer, soundSynth } from '../utils/soundSynth';

export type CorrectionMode = 'guard' | 'backspace';

export type ShiftSide = 'left' | 'right';

export interface SyllableTarget {
  id: string;
  char: string;
  jamos: string[];
  keyCodes: string[];
  needsShift: boolean[];
  shiftSides: (ShiftSide | undefined)[];
  setIndex: number;
  itemIndex: number;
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
  errorJamo: string;
  activeFinger: FingerId;
  targetKeyCode: string;
  targetNeedsShift: boolean;
  targetShiftSide?: ShiftSide;
  isErrorState: boolean;
  isErrorShake: boolean;
  isCapsLocked: boolean;
  isHomeCheckinActive: boolean;
  isSetBreakActive: boolean;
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

export interface StageSetsConfig {
  /** 출제 단위: 'syllable'(기본 4음절×3세트) | 'word'(2단어×5세트) | 'item'(어절·문장 1항목씩, 단일 묶음) */
  setMode?: 'syllable' | 'word' | 'item';
  /** 'word' 모드일 때 세트당 출제 단어 수 (기본 2) */
  itemsPerSet?: number;
  /** 'word' 모드일 때 총 세트 수 (기본 5) */
  totalSets?: number;
  /** 1세트 출제 풀 */
  intro: readonly string[];
  /** 2세트 출제 풀 */
  practice: readonly string[];
  /** 3세트 출제 풀 (미지정 시 전체 풀) */
  review?: readonly string[];
}

export interface TypingEngineConfig {
  stageId: string;
  correctionMode: CorrectionMode;
  syllablePool: readonly string[];
  sets?: StageSetsConfig;
  isHomeCheckinActive?: boolean;
  enableSetBreaks?: boolean;
  totalCount?: number;
  fixedCount?: number;
  rng?: () => number;
  sound?: SoundPlayer;
}

export interface KeyInput {
  code: string;
  key?: string;
  shiftKey?: boolean;
  capsLock?: boolean;
}

const IGNORED_KEY_CODES = new Set([
  '',
  'Unidentified',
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
  'ContextMenu',
  'HangulMode',
  'HanjaMode',
  'Lang1',
  'Lang2',
  'IntlRo',
  'IntlYen',
]);

const IGNORED_KEY_NAMES = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Tab',
  'Escape',
  'ContextMenu',
  'HangulMode',
  'HanjaMode',
  'KanaMode',
  'KanjiMode',
  'Unidentified',
  'Dead',
]);

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createSyllableTarget(
  char: string,
  index: number,
  setIndex = Math.floor(index / SET_SIZE),
  itemIndex = index,
): SyllableTarget {
  const jamos = decomposeText(char);
  const keyCodes: string[] = [];
  const needsShift: boolean[] = [];
  const shiftSides: (ShiftSide | undefined)[] = [];

  for (const jamo of jamos) {
    const lookup = getKeyLookupByJamo(jamo);
    if (!lookup) {
      throw new Error(`Unsupported jamo "${jamo}" in syllable "${char}"`);
    }
    keyCodes.push(lookup.config.code);
    needsShift.push(lookup.needsShift);
    shiftSides.push(lookup.shiftSide);
  }

  return {
    id: `${index}-${char}`,
    char,
    jamos,
    keyCodes,
    needsShift,
    shiftSides,
    setIndex,
    itemIndex,
    completed: false,
  };
}

export const SET_SIZE = 4;
export const TOTAL_SETS = 3;

function pickWithoutAdjacentDuplicate(
  candidates: readonly string[],
  lastChar: string | undefined,
  rng: () => number,
): string[] {
  const pool = shuffleWithRng(candidates, rng);
  if (
    lastChar !== undefined &&
    pool.length > 1 &&
    Array.from(pool[0])[0] === lastChar
  ) {
    const swapIdx = pool.findIndex((item) => Array.from(item)[0] !== lastChar);
    if (swapIdx > 0) {
      [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
    }
  }
  return pool;
}

function fillSetFromPool(
  pool: readonly string[],
  count: number,
  lastChar: string | undefined,
  rng: () => number,
  fallbackPool?: readonly string[],
): string[] {
  const result: string[] = [];
  const usedItems = new Set<string>();
  let prev = lastChar;
  let guard = 0;

  while (result.length < count && guard < 64) {
    guard += 1;
    const remaining = count - result.length;
    const fitting = pool.filter((item) => Array.from(item).length <= remaining);
    const unusedFitting = fitting.filter((item) => !usedItems.has(item));
    const primary = unusedFitting.length > 0 ? unusedFitting : fitting;

    const source =
      primary.length > 0
        ? primary
        : (fallbackPool ?? []).filter(
            (item) => Array.from(item).length <= remaining,
          );

    if (source.length === 0) break;

    const candidates = pickWithoutAdjacentDuplicate(source, prev, rng);
    const picked = candidates[0];
    usedItems.add(picked);

    for (const ch of Array.from(picked)) {
      if (result.length >= count) break;
      result.push(ch);
      prev = ch;
    }
  }

  return result;
}

function pickItemsForSet(
  source: readonly string[],
  count: number,
  rng: () => number,
): string[] {
  if (source.length === 0) return [];
  const shuffled = shuffleWithRng(source, rng);
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    result.push(shuffled[i % shuffled.length]);
  }
  return result;
}

/**
 * 1세션 출제 큐를 생성합니다.
 * - sets.setMode === 'item'이면 1·2·3세트마다 지정된 개수(itemsPerSet, 기본 3)의 단어·어절·문장 항목을 뽑아 음절 시퀀스로 펼칩니다.
 * - sets가 주어지면 1·2·3세트 모두 각 세트의 풀 범위 내에서 인접 중복 없이 랜덤 추출합니다.
 * - sets가 없으면 1세트(전반 4개) 고정 + 2~3세트(후반 8개) 인접 중복 방지 셔플로 구성합니다.
 */
export function buildSessionQueue(
  pool: readonly string[],
  options?: {
    sets?: StageSetsConfig;
    totalCount?: number;
    fixedCount?: number;
    rng?: () => number;
  },
): SyllableTarget[] {
  if (pool.length === 0) {
    throw new Error('syllablePool must not be empty');
  }

  const rng = options?.rng ?? Math.random;

  if (options?.sets && options.sets.setMode === 'word') {
    const { intro, practice, review, itemsPerSet = 2, totalSets = 5 } =
      options.sets;
    const reviewPool = review && review.length > 0 ? review : pool;
    const usedWords = new Set<string>();
    const targets: SyllableTarget[] = [];
    let globalCharIdx = 0;
    let globalItemIdx = 0;

    for (let setIndex = 0; setIndex < totalSets; setIndex++) {
      // 5세트 기준: 0~1세트는 intro, 2~3세트는 practice, 4세트는 review 우선
      const primaryPool =
        totalSets === 5
          ? setIndex < 2
            ? intro
            : setIndex < 4
              ? practice
              : reviewPool
          : setIndex === 0
            ? intro
            : setIndex === 1
              ? practice
              : reviewPool;

      const unusedPrimary = primaryPool.filter((w) => !usedWords.has(w));
      const fallbackUnused = pool.filter((w) => !usedWords.has(w));
      const source =
        unusedPrimary.length >= itemsPerSet
          ? unusedPrimary
          : fallbackUnused.length >= itemsPerSet
            ? fallbackUnused
            : primaryPool;

      const picked = pickItemsForSet(source, itemsPerSet, rng);
      for (const word of picked) {
        usedWords.add(word);
        for (const ch of Array.from(word)) {
          targets.push(
            createSyllableTarget(ch, globalCharIdx, setIndex, globalItemIdx),
          );
          globalCharIdx += 1;
        }
        globalItemIdx += 1;
      }
    }

    return targets;
  }

  if (options?.sets && options.sets.setMode === 'item') {
    const { intro, practice, review } = options.sets;
    const allItems = [
      ...shuffleWithRng(intro, rng),
      ...shuffleWithRng(practice, rng),
      ...(review && review.length > 0 ? shuffleWithRng(review, rng) : []),
    ];
    const targets: SyllableTarget[] = [];
    let globalCharIdx = 0;

    allItems.forEach((item, itemIdx) => {
      for (const ch of Array.from(item)) {
        targets.push(createSyllableTarget(ch, globalCharIdx, 0, itemIdx));
        globalCharIdx += 1;
      }
    });

    return targets;
  }

  if (options?.sets && options.totalCount === undefined) {
    const { intro, practice, review } = options.sets;
    const set1 = fillSetFromPool(intro, SET_SIZE, undefined, rng);
    const set2 = fillSetFromPool(
      practice,
      SET_SIZE,
      set1[set1.length - 1],
      rng,
      intro,
    );
    const reviewSource = review && review.length > 0 ? review : pool;
    const set3 = fillSetFromPool(
      reviewSource,
      SET_SIZE,
      set2[set2.length - 1],
      rng,
      intro,
    );
    return [...set1, ...set2, ...set3].map((char, idx) =>
      createSyllableTarget(char, idx),
    );
  }

  const totalCount = options?.totalCount ?? SET_SIZE * TOTAL_SETS;
  const fixedCount = Math.min(options?.fixedCount ?? SET_SIZE, totalCount);

  const selected: string[] = [];

  for (let i = 0; i < fixedCount; i++) {
    selected.push(pool[i % pool.length]);
  }

  const remaining = totalCount - fixedCount;
  if (remaining > 0) {
    const shuffled = fillSetFromPool(
      pool,
      remaining,
      selected[selected.length - 1],
      rng,
    );
    selected.push(...shuffled);
  }

  return selected.map((char, idx) => createSyllableTarget(char, idx));
}

export class TypingEngine {
  private state: EngineSessionState;
  private readonly sound: SoundPlayer;
  private readonly enableSetBreaks: boolean;
  private readonly stateListeners = new Set<(state: EngineSessionState) => void>();
  private readonly eventListeners = new Set<(event: TypingEngineEvent) => void>();

  constructor(config: TypingEngineConfig) {
    this.sound = config.sound ?? soundSynth;
    this.enableSetBreaks = config.enableSetBreaks ?? false;
    const queue = buildSessionQueue(config.syllablePool, {
      sets: config.sets,
      totalCount: config.totalCount,
      fixedCount: config.fixedCount,
      rng: config.rng,
    });

    const firstKeyCode = queue[0]?.keyCodes[0] ?? 'KeyF';
    const firstNeedsShift = queue[0]?.needsShift[0] ?? false;
    const firstShiftSide = queue[0]?.shiftSides[0];
    const firstFinger = KEYBOARD_SSOT[firstKeyCode]?.finger ?? 'left_index';

    this.state = {
      stageId: config.stageId,
      correctionMode: config.correctionMode,
      queue,
      currentSyllableIndex: 0,
      currentStrokeIndex: 0,
      morphingDisplayChar: '',
      errorJamo: '',
      activeFinger: firstFinger,
      targetKeyCode: firstKeyCode,
      targetNeedsShift: firstNeedsShift,
      targetShiftSide: firstShiftSide,
      isErrorState: false,
      isErrorShake: false,
      isCapsLocked: false,
      isHomeCheckinActive: config.isHomeCheckinActive ?? false,
      isSetBreakActive: false,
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

  public completeSetBreak(): void {
    if (!this.state.isSetBreakActive) return;
    this.state.isSetBreakActive = false;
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

    const isIgnoredKey =
      IGNORED_KEY_CODES.has(input.code) ||
      (input.key !== undefined && IGNORED_KEY_NAMES.has(input.key)) ||
      (input.key === 'Process' && !KEYBOARD_SSOT[input.code]);

    if (isIgnoredKey) {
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

    if (this.state.isSetBreakActive) {
      if (input.code === 'Space') {
        this.completeSetBreak();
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
        this.state.errorJamo = '';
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

    // 정상 상태에서 Backspace 입력 시 오타로 처리하지 않고 직전 타수를 지움
    if (input.code === 'Backspace') {
      if (this.state.currentStrokeIndex > 0) {
        this.state.currentStrokeIndex -= 1;
        this.state.morphingDisplayChar = getMorphingDisplayChar(
          currentTarget.char,
          this.state.currentStrokeIndex,
        );
        this.syncTargetGuides();
        this.sound.playHit();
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
          const nextTarget = this.state.queue[this.state.currentSyllableIndex];
          if (
            this.enableSetBreaks &&
            nextTarget &&
            nextTarget.setIndex !== currentTarget.setIndex
          ) {
            this.state.isSetBreakActive = true;
          }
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
      this.state.errorJamo = this.getInputDisplayChar(input);
      this.state.activeFinger = KEYBOARD_SSOT.Backspace.finger;
      this.state.targetKeyCode = 'Backspace';
      this.state.targetNeedsShift = false;
      this.state.targetShiftSide = undefined;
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

  private getInputDisplayChar(input: KeyInput): string {
    const keyConfig = KEYBOARD_SSOT[input.code];
    if (!keyConfig) return '✕';

    if (input.shiftKey && keyConfig.charKoShift) {
      return keyConfig.charKoShift;
    }
    if (input.shiftKey && keyConfig.charShift) {
      return keyConfig.charShift;
    }
    if (
      keyConfig.code === 'Backspace' ||
      keyConfig.code === 'Enter' ||
      keyConfig.code === 'Space'
    ) {
      return '✕';
    }
    return keyConfig.charKo;
  }

  private syncTargetGuides(): void {
    const target = this.state.queue[this.state.currentSyllableIndex];
    if (!target) return;

    const code = target.keyCodes[this.state.currentStrokeIndex];
    const needsShift = target.needsShift[this.state.currentStrokeIndex];
    const shiftSide = target.shiftSides[this.state.currentStrokeIndex];
    const keyConfig = KEYBOARD_SSOT[code];

    this.state.targetKeyCode = code;
    this.state.targetNeedsShift = needsShift;
    this.state.targetShiftSide = shiftSide;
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

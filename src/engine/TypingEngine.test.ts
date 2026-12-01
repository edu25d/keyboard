import { describe, expect, it, vi } from 'vitest';
import { type SoundPlayer } from '../utils/soundSynth';
import {
  buildSessionQueue,
  TypingEngine,
  type TypingEngineEvent,
} from './TypingEngine';

function createMockSound(): SoundPlayer {
  return {
    playHit: vi.fn(),
    playComplete: vi.fn(),
    playMiss: vi.fn(),
    playStamp: vi.fn(),
  };
}

describe('buildSessionQueue', () => {
  it('creates 12 items (4 per set x 3 sets) with first 4 fixed and last 8 shuffled', () => {
    const pool = ['로', '러', '호', '허'];
    const queue = buildSessionQueue(pool, { rng: () => 0.42 });

    expect(queue).toHaveLength(12);
    expect(queue.slice(0, 4).map((q) => q.char)).toEqual(['로', '러', '호', '허']);
    for (const item of queue.slice(4)) {
      expect(pool).toContain(item.char);
    }
    for (let i = 1; i < queue.length; i++) {
      expect(queue[i].char).not.toBe(queue[i - 1].char);
    }
  });

  it('builds 3 randomized sets when sets config is provided without adjacent duplicates', () => {
    const sets = {
      intro: ['로', '러', '호', '허'],
      practice: ['롤', '헐', '홀', '럴'],
      review: ['로', '러', '호', '허', '롤', '헐', '홀', '럴'],
    };
    const queue = buildSessionQueue(['로', '러', '호', '허', '롤', '헐', '홀', '럴'], {
      sets,
      rng: () => 0.37,
    });

    expect(queue).toHaveLength(12);
    for (const item of queue.slice(0, 4)) {
      expect(sets.intro).toContain(item.char);
    }
    for (const item of queue.slice(4, 8)) {
      expect(sets.practice).toContain(item.char);
    }
    for (const item of queue.slice(8, 12)) {
      expect(sets.review).toContain(item.char);
    }
    for (let i = 1; i < queue.length; i++) {
      expect(queue[i].char).not.toBe(queue[i - 1].char);
    }
  });

  it('splits 2-syllable and 3-syllable word pools into 1-char targets keeping 4 cards per set', () => {
    const sets = {
      intro: ['까', '꼬', '땀', '빵'],
      practice: ['나무', '바다', '구름', '토끼'],
      review: ['도토리', '다람쥐', '무지개'],
    };
    const queue = buildSessionQueue(
      ['까', '꼬', '땀', '빵', '나무', '바다', '구름', '토끼', '도토리', '다람쥐', '무지개'],
      { sets, rng: () => 0.25 },
    );

    expect(queue).toHaveLength(12);
    for (const item of queue) {
      expect(Array.from(item.char)).toHaveLength(1);
    }
    const set2Word = queue.slice(4, 6).map((q) => q.char).join('');
    const set2WordB = queue.slice(6, 8).map((q) => q.char).join('');
    expect(sets.practice).toContain(set2Word);
    expect(sets.practice).toContain(set2WordB);

    const set3Word = queue.slice(8, 11).map((q) => q.char).join('');
    expect(sets.review).toContain(set3Word);
    expect(sets.intro).toContain(queue[11].char);
  });
});

describe('TypingEngine', () => {
  it('updates morphing state, finger guides, and sounds on each stroke', () => {
    const sound = createMockSound();
    const events: TypingEngineEvent[] = [];
    const engine = new TypingEngine({
      stageId: '1-B',
      correctionMode: 'guard',
      syllablePool: ['헐', '롤', '홀', '럴'],
      totalCount: 2,
      fixedCount: 2,
      sound,
    });
    engine.onEvent((e) => events.push(e));

    // Initial target: '헐' -> 'ㅎ' (KeyG, left_index)
    expect(engine.getState().targetKeyCode).toBe('KeyG');
    expect(engine.getState().activeFinger).toBe('left_index');
    expect(engine.getState().morphingDisplayChar).toBe('');

    // Stroke 1: 'ㅎ' (KeyG) -> morphs to 'ㅎ', next is 'ㅓ' (KeyJ, right_index)
    engine.handleKeyDown({ code: 'KeyG' });
    expect(engine.getState().morphingDisplayChar).toBe('ㅎ');
    expect(engine.getState().targetKeyCode).toBe('KeyJ');
    expect(engine.getState().activeFinger).toBe('right_index');
    expect(sound.playHit).toHaveBeenCalledTimes(1);

    // Stroke 2: 'ㅓ' (KeyJ) -> morphs to '허', next is 'ㄹ' (KeyF, left_index)
    engine.handleKeyDown({ code: 'KeyJ' });
    expect(engine.getState().morphingDisplayChar).toBe('허');
    expect(engine.getState().targetKeyCode).toBe('KeyF');
    expect(engine.getState().activeFinger).toBe('left_index');
    expect(sound.playHit).toHaveBeenCalledTimes(2);

    // Stroke 3: 'ㄹ' (KeyF) -> completes '헐', moves to '롤'
    engine.handleKeyDown({ code: 'KeyF' });
    expect(sound.playComplete).toHaveBeenCalledTimes(1);
    expect(engine.getState().currentSyllableIndex).toBe(1);
    expect(engine.getState().currentStrokeIndex).toBe(0);
    expect(engine.getState().morphingDisplayChar).toBe('');
    expect(engine.getState().queue[0].completed).toBe(true);
    expect(events.some((e) => e.type === 'syllable_complete' && e.char === '헐')).toBe(
      true,
    );
  });

  it('handles guard mode misses in place without requiring Backspace', () => {
    const sound = createMockSound();
    const engine = new TypingEngine({
      stageId: '1-A',
      correctionMode: 'guard',
      syllablePool: ['로', '러', '호', '허'],
      totalCount: 1,
      fixedCount: 1,
      sound,
    });

    // Miss on 'ㄹ' (KeyF) by pressing KeyA
    engine.handleKeyDown({ code: 'KeyA' });
    let state = engine.getState();
    expect(state.isErrorState).toBe(false);
    expect(state.isErrorShake).toBe(true);
    expect(state.targetKeyCode).toBe('KeyF');
    expect(state.streak).toBe(0);
    expect(state.totalKeystrokes).toBe(1);
    expect(state.correctKeystrokes).toBe(0);
    expect(state.accuracy).toBe(0);
    expect(sound.playMiss).toHaveBeenCalledTimes(1);

    // Immediate retry with KeyF passes
    engine.handleKeyDown({ code: 'KeyF' });
    state = engine.getState();
    expect(state.isErrorShake).toBe(false);
    expect(state.morphingDisplayChar).toBe('ㄹ');
    expect(state.streak).toBe(1);
    expect(state.accuracy).toBe(50);
  });

  it('ignores Shift presses (including ShiftRight or non-standard code with key="Shift")', () => {
    const sound = createMockSound();
    const engine = new TypingEngine({
      stageId: '6',
      correctionMode: 'backspace',
      syllablePool: ['쓰'],
      totalCount: 1,
      fixedCount: 1,
      sound,
    });

    engine.handleKeyDown({ code: 'ShiftRight', key: 'Shift', shiftKey: true });
    engine.handleKeyDown({ code: 'Unidentified', key: 'Shift', shiftKey: true });
    expect(engine.getState().isErrorState).toBe(false);
    expect(sound.playMiss).not.toHaveBeenCalled();

    engine.handleKeyDown({ code: 'KeyT', shiftKey: true });
    expect(engine.getState().morphingDisplayChar).toBe('ㅆ');
  });

  it('handles backspace mode misses by requiring Backspace with right_pinky', () => {
    const sound = createMockSound();
    const events: TypingEngineEvent[] = [];
    const engine = new TypingEngine({
      stageId: '3',
      correctionMode: 'backspace',
      syllablePool: ['미'],
      totalCount: 1,
      fixedCount: 1,
      sound,
    });
    engine.onEvent((e) => events.push(e));

    // Miss on 'ㅁ' (KeyA) by pressing KeyS -> errorJamo is 'ㄴ', morphingDisplayChar stays ''
    engine.handleKeyDown({ code: 'KeyS' });
    let state = engine.getState();
    expect(state.isErrorState).toBe(true);
    expect(state.morphingDisplayChar).toBe('');
    expect(state.errorJamo).toBe('ㄴ');
    expect(state.activeFinger).toBe('right_pinky');
    expect(state.targetKeyCode).toBe('Backspace');
    expect(sound.playMiss).toHaveBeenCalledTimes(1);

    // Typing the right key while in error state is blocked until Backspace
    engine.handleKeyDown({ code: 'KeyA' });
    expect(engine.getState().isErrorState).toBe(true);
    expect(engine.getState().currentStrokeIndex).toBe(0);
    expect(sound.playMiss).toHaveBeenCalledTimes(2);

    // Pressing Backspace clears error state and errorJamo, and restores KeyA target
    engine.handleKeyDown({ code: 'Backspace' });
    state = engine.getState();
    expect(state.isErrorState).toBe(false);
    expect(state.isErrorShake).toBe(false);
    expect(state.morphingDisplayChar).toBe('');
    expect(state.errorJamo).toBe('');
    expect(state.targetKeyCode).toBe('KeyA');
    expect(state.activeFinger).toBe('left_pinky');
    expect(events.some((e) => e.type === 'backspace_cleared')).toBe(true);

    // Now KeyA succeeds -> 'ㅁ', then miss 'ㅣ' with KeyK ('ㅏ') -> morphingDisplayChar stays 'ㅁ', errorJamo is 'ㅏ'
    engine.handleKeyDown({ code: 'KeyA' });
    expect(engine.getState().morphingDisplayChar).toBe('ㅁ');

    engine.handleKeyDown({ code: 'KeyK' });
    state = engine.getState();
    expect(state.isErrorState).toBe(true);
    expect(state.morphingDisplayChar).toBe('ㅁ');
    expect(state.errorJamo).toBe('ㅏ');

    // Backspace clears errorJamo 'ㅏ' and keeps 'ㅁ'
    engine.handleKeyDown({ code: 'Backspace' });
    state = engine.getState();
    expect(state.isErrorState).toBe(false);
    expect(state.morphingDisplayChar).toBe('ㅁ');
    expect(state.errorJamo).toBe('');

    // Pressing Backspace when not in error state erases the last typed stroke ('ㅁ' -> '') without counting as a miss
    engine.handleKeyDown({ code: 'Backspace' });
    state = engine.getState();
    expect(state.isErrorState).toBe(false);
    expect(state.currentStrokeIndex).toBe(0);
    expect(state.morphingDisplayChar).toBe('');
    expect(state.targetKeyCode).toBe('KeyA');

    // Pressing Backspace at stroke 0 is a no-op
    const prevTotal = state.totalKeystrokes;
    engine.handleKeyDown({ code: 'Backspace' });
    state = engine.getState();
    expect(state.isErrorState).toBe(false);
    expect(state.totalKeystrokes).toBe(prevTotal);
  });

  it('handles home check-in, CapsLock detection, and full session completion', () => {
    const sound = createMockSound();
    const events: TypingEngineEvent[] = [];
    const engine = new TypingEngine({
      stageId: '1-A',
      correctionMode: 'guard',
      syllablePool: ['로'],
      isHomeCheckinActive: true,
      totalCount: 1,
      fixedCount: 1,
      sound,
    });
    engine.onEvent((e) => events.push(e));

    // Typing is ignored during home check-in, except CapsLock tracking and Space
    engine.handleKeyDown({ code: 'KeyF', capsLock: true });
    expect(engine.getState().isHomeCheckinActive).toBe(true);
    expect(engine.getState().isCapsLocked).toBe(true);
    expect(engine.getState().totalKeystrokes).toBe(0);

    // Space finishes home check-in
    engine.handleKeyDown({ code: 'Space', capsLock: false });
    expect(engine.getState().isHomeCheckinActive).toBe(false);
    expect(engine.getState().isCapsLocked).toBe(false);

    // Complete '로' (KeyF + KeyH)
    engine.handleKeyDown({ code: 'KeyF' });
    engine.handleKeyDown({ code: 'KeyH' });

    const finalState = engine.getState();
    expect(finalState.isSessionCompleted).toBe(true);
    expect(finalState.accuracy).toBe(100);
    expect(finalState.streakMax).toBe(2);
    expect(sound.playStamp).toHaveBeenCalledTimes(1);
    expect(
      events.some(
        (e) =>
          e.type === 'session_complete' &&
          e.accuracy === 100 &&
          e.streakMax === 2,
      ),
    ).toBe(true);
  });

  it('supports word (2x5) and item (single-set) modes with spaces, punctuation, and contralateral shiftSide', () => {
    const sound = createMockSound();
    const wordEngine = new TypingEngine({
      stageId: '6',
      correctionMode: 'backspace',
      syllablePool: ['가', '나', '다', '라', '마', '바', '사', '아', '자', '차'],
      sets: {
        setMode: 'word',
        itemsPerSet: 2,
        totalSets: 5,
        intro: ['가', '나', '다', '라'],
        practice: ['마', '바', '사', '아'],
        review: ['자', '차'],
      },
      enableSetBreaks: true,
      rng: () => 0,
      sound,
    });
    const wq = wordEngine.getState().queue;
    expect(wq).toHaveLength(10);
    expect(new Set(wq.map((t) => t.setIndex)).size).toBe(5);

    const engine = new TypingEngine({
      stageId: '19',
      correctionMode: 'backspace',
      syllablePool: ['가!', '나?'],
      sets: {
        setMode: 'item',
        intro: ['가!'],
        practice: ['나?'],
        review: ['가 나'],
      },
      enableSetBreaks: true,
      rng: () => 0,
      sound,
    });

    const q = engine.getState().queue;
    expect(q.map((t) => t.char).join('')).toBe('가!나?가 나');
    expect(q.every((t) => t.setIndex === 0)).toBe(true);
    expect(q[0].itemIndex).toBe(0);
    expect(q[2].itemIndex).toBe(1);
    expect(q[4].itemIndex).toBe(2);

    // Type '가' (KeyR + KeyK) -> next target is '!' (Digit1 + right Shift)
    engine.handleKeyDown({ code: 'KeyR' });
    engine.handleKeyDown({ code: 'KeyK' });
    expect(engine.getState().targetKeyCode).toBe('Digit1');
    expect(engine.getState().targetNeedsShift).toBe(true);
    expect(engine.getState().targetShiftSide).toBe('right');

    // Type '!' -> moves to next item without set break in single-set item mode
    engine.handleKeyDown({ code: 'Digit1', shiftKey: true });
    expect(engine.getState().isSetBreakActive).toBe(false);
    expect(engine.getState().targetKeyCode).toBe('KeyS');
  });
});

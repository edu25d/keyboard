import { describe, expect, it } from 'vitest';
import { decomposeText } from '../utils/hangul';
import {
  CURRICULUM_STAGES,
  evaluateMasteryGate,
  getNextStage,
  getStageById,
  MASTERY_ACCURACY_THRESHOLD,
} from './curriculum';
import { getKeyLookupByJamo } from './keyboardLayout';

describe('curriculum', () => {
  it('defines 17 stages across foundation, finger_pillar, and integration phases', () => {
    expect(CURRICULUM_STAGES.map((s) => s.id)).toEqual([
      '1',
      '2',
      '3',
      '4-1',
      '4-2',
      '4-3',
      '4-4',
      '4-5',
      '4-6',
      '4-7',
      '4-8',
      '4-9',
      '4-10',
      '4-11',
      '4-12',
      '5',
      '6',
    ]);

    for (const stage of CURRICULUM_STAGES.slice(0, 2)) {
      expect(stage.correctionMode).toBe('guard');
      expect(stage.kind).toBe('foundation');
    }
    expect(CURRICULUM_STAGES[2].correctionMode).toBe('backspace');
    expect(CURRICULUM_STAGES[2].kind).toBe('foundation');

    for (const stage of CURRICULUM_STAGES.slice(3, 15)) {
      expect(stage.correctionMode).toBe('backspace');
      expect(stage.kind).toBe('finger_pillar');
      expect(stage.allowedKeyCodes).toContain('Backspace');
    }

    for (const stage of CURRICULUM_STAGES.slice(15)) {
      expect(stage.correctionMode).toBe('backspace');
      expect(stage.kind).toBe('integration');
      expect(stage.allowedKeyCodes).toContain('Backspace');
    }
  });

  it('includes every required physical key in allowedKeyCodes and mixes 2/3-stroke items in Phase 2', () => {
    for (const stage of CURRICULUM_STAGES) {
      const allowedSet = new Set(stage.allowedKeyCodes);
      for (const item of stage.syllablePool) {
        for (const jamo of decomposeText(item)) {
          const lookup = getKeyLookupByJamo(jamo);
          expect(lookup).toBeDefined();
          expect(allowedSet.has(lookup!.config.code)).toBe(true);
        }
      }

      expect(stage.sets.intro.length).toBeGreaterThanOrEqual(4);
      expect(stage.sets.practice.length).toBeGreaterThanOrEqual(4);

      if (stage.kind === 'finger_pillar') {
        const strokeCounts = stage.sets.intro.map((c) => decomposeText(c).length);
        expect(strokeCounts.some((len) => len === 2)).toBe(true);
        expect(strokeCounts.some((len) => len >= 3)).toBe(true);
      }
    }
  });

  it('resolves stage lookup and next stage progression', () => {
    expect(getStageById('3').title).toBe('3단계 · 가운데 줄 완성');
    expect(getNextStage('1')?.id).toBe('2');
    expect(getNextStage('3')?.id).toBe('4-1');
    expect(getNextStage('4-12')?.id).toBe('5');
    expect(getNextStage('6')).toBeUndefined();
  });
});

describe('evaluateMasteryGate', () => {
  it('passes at >= 80% (2 stars) and awards 3 stars at >= 90%', () => {
    expect(MASTERY_ACCURACY_THRESHOLD).toBe(80);

    const exactPass = evaluateMasteryGate(80);
    expect(exactPass.passed).toBe(true);
    expect(exactPass.stars).toBe(2);
    expect(exactPass.headline).toBe('잘했어요! 다음 단계 통과!');

    const highTwo = evaluateMasteryGate(89);
    expect(highTwo.passed).toBe(true);
    expect(highTwo.stars).toBe(2);

    const threeStars = evaluateMasteryGate(95);
    expect(threeStars.passed).toBe(true);
    expect(threeStars.stars).toBe(3);
    expect(threeStars.headline).toBe('정말 완벽해요! 최고예요!');

    const perfect = evaluateMasteryGate(100);
    expect(perfect.passed).toBe(true);
    expect(perfect.stars).toBe(3);
    expect(perfect.headline).toBe('100점 만점! 완벽해요!');
  });

  it('tailors headline for final stage without a next stage', () => {
    const finalClear = evaluateMasteryGate(100, false);
    expect(finalClear.passed).toBe(true);
    expect(finalClear.headline).toBe('🎉 축하해요! 타자 마스터 탄생!');

    const finalPassTwo = evaluateMasteryGate(85, false);
    expect(finalPassTwo.passed).toBe(true);
    expect(finalPassTwo.headline).toBe('대단해요! 모든 단계를 마쳤어요!');
  });

  it('requires retry below 80%', () => {
    const low = evaluateMasteryGate(79);
    expect(low.passed).toBe(false);
    expect(low.stars).toBe(1);
    expect(low.headline).toBe('아쉬워요! 한 번 더 해볼까요?');
  });
});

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
  it('defines 20 stages across basic, intermediate, advanced, and practical groups', () => {
    expect(CURRICULUM_STAGES.map((s) => s.id)).toEqual(
      Array.from({ length: 20 }, (_, i) => String(i + 1)),
    );

    expect(
      CURRICULUM_STAGES.filter((s) => s.group === 'basic').map((s) => s.id),
    ).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(
      CURRICULUM_STAGES.filter((s) => s.group === 'intermediate').map(
        (s) => s.id,
      ),
    ).toEqual(['7', '8', '9', '10', '11', '12']);
    expect(
      CURRICULUM_STAGES.filter((s) => s.group === 'advanced').map((s) => s.id),
    ).toEqual(['13', '14', '15', '16']);
    expect(
      CURRICULUM_STAGES.filter((s) => s.group === 'practical').map((s) => s.id),
    ).toEqual(['17', '18', '19', '20']);

    for (const stage of CURRICULUM_STAGES.slice(0, 2)) {
      expect(stage.correctionMode).toBe('guard');
      expect(stage.kind).toBe('foundation');
    }

    for (const stage of CURRICULUM_STAGES.slice(2)) {
      expect(stage.correctionMode).toBe('backspace');
      expect(stage.allowedKeyCodes).toContain('Backspace');
    }
  });

  it('includes every required physical key in allowedKeyCodes across all 20 stages', () => {
    for (const stage of CURRICULUM_STAGES) {
      const allowedSet = new Set(stage.allowedKeyCodes);
      for (const item of stage.syllablePool) {
        for (const jamo of decomposeText(item)) {
          const lookup = getKeyLookupByJamo(jamo);
          expect(lookup).toBeDefined();
          expect(allowedSet.has(lookup!.config.code)).toBe(true);
        }
      }

      if (stage.sets.setMode === 'item') {
        expect(stage.sets.intro.length).toBeGreaterThanOrEqual(
          stage.sets.itemsPerSet ?? 3,
        );
        expect(stage.sets.practice.length).toBeGreaterThanOrEqual(
          stage.sets.itemsPerSet ?? 3,
        );
      } else {
        expect(stage.sets.intro.length).toBeGreaterThanOrEqual(2);
        expect(stage.sets.practice.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('resolves stage lookup and next stage progression', () => {
    expect(getStageById('3').title).toContain('3단계');
    expect(getNextStage('1')?.id).toBe('2');
    expect(getNextStage('6')?.id).toBe('7');
    expect(getNextStage('19')?.id).toBe('20');
    expect(getNextStage('20')).toBeUndefined();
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

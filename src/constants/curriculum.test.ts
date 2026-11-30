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
  it('defines 7 stages from 1-A through 5 with proper correction modes', () => {
    expect(CURRICULUM_STAGES.map((s) => s.id)).toEqual([
      '1-A',
      '1-B',
      '2-A',
      '2-B',
      '3',
      '4',
      '5',
    ]);

    for (const stage of CURRICULUM_STAGES.slice(0, 4)) {
      expect(stage.correctionMode).toBe('guard');
    }
    for (const stage of CURRICULUM_STAGES.slice(4)) {
      expect(stage.correctionMode).toBe('backspace');
      expect(stage.allowedKeyCodes).toContain('Backspace');
    }
  });

  it('includes every required physical key in allowedKeyCodes for each stage', () => {
    for (const stage of CURRICULUM_STAGES) {
      const allowedSet = new Set(stage.allowedKeyCodes);
      for (const item of stage.syllablePool) {
        for (const jamo of decomposeText(item)) {
          const lookup = getKeyLookupByJamo(jamo);
          expect(lookup).toBeDefined();
          expect(allowedSet.has(lookup!.config.code)).toBe(true);
        }
      }
    }
  });

  it('resolves stage lookup and next stage progression', () => {
    expect(getStageById('3').backspaceOnboarding).toBeDefined();
    expect(getNextStage('1-A')?.id).toBe('1-B');
    expect(getNextStage('5')).toBeUndefined();
  });
});

describe('evaluateMasteryGate', () => {
  it('passes at >= 95% and awards 2 or 3 stars', () => {
    expect(MASTERY_ACCURACY_THRESHOLD).toBe(95);

    const exact = evaluateMasteryGate(95);
    expect(exact.passed).toBe(true);
    expect(exact.stars).toBe(2);

    const perfect = evaluateMasteryGate(100);
    expect(perfect.passed).toBe(true);
    expect(perfect.stars).toBe(3);
  });

  it('requires retry below 95%', () => {
    const low = evaluateMasteryGate(94);
    expect(low.passed).toBe(false);
    expect(low.stars).toBe(1);
  });
});

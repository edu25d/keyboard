import { describe, expect, it } from 'vitest';
import {
  classifyErrorPattern,
  getErrorClipPath,
  getErrorOverlayStyle,
} from './hangulErrorClip';

describe('hangulErrorClip', () => {
  it('classifies Hangul error patterns accurately', () => {
    // ㅁ + ㅏ -> vertical_vowel
    expect(classifyErrorPattern(['ㅁ'], 'ㅏ')).toBe('vertical_vowel');
    // ㄱ + ㅗ + ㅏ -> vertical_vowel (2nd part of diphthong)
    expect(classifyErrorPattern(['ㄱ', 'ㅗ'], 'ㅏ')).toBe('vertical_vowel');
    // ㅁ + ㅗ -> horizontal_vowel
    expect(classifyErrorPattern(['ㅁ'], 'ㅗ')).toBe('horizontal_vowel');
    // ㅎ + ㅓ + ㅁ -> final_after_vertical
    expect(classifyErrorPattern(['ㅎ', 'ㅓ'], 'ㅁ')).toBe(
      'final_after_vertical',
    );
    // ㄹ + ㅗ + ㄱ -> final_after_horizontal
    expect(classifyErrorPattern(['ㄹ', 'ㅗ'], 'ㄱ')).toBe(
      'final_after_horizontal',
    );
    // ㄷ + ㅏ + ㄹ + ㄱ -> complex_final_second
    expect(classifyErrorPattern(['ㄷ', 'ㅏ', 'ㄹ'], 'ㄱ')).toBe(
      'complex_final_second',
    );
  });

  it('returns valid CSS inset clip-path strings for each pattern', () => {
    expect(getErrorClipPath('마', ['ㅁ'], 'ㅏ')).toMatch(
      /^inset\(0 0 0 \d+(\.\d+)?%\)$/,
    );
    expect(getErrorClipPath('모', ['ㅁ'], 'ㅗ')).toMatch(
      /^inset\(\d+(\.\d+)?% 0 0 0\)$/,
    );
    expect(getErrorClipPath('험', ['ㅎ', 'ㅓ'], 'ㅁ')).toMatch(
      /^inset\(\d+(\.\d+)?% 0 0 0\)$/,
    );
    expect(getErrorClipPath('닭', ['ㄷ', 'ㅏ', 'ㄹ'], 'ㄱ')).toMatch(
      /^inset\(\d+(\.\d+)?% 0 0 \d+(\.\d+)?%\)$/,
    );
  });

  it('returns overlay styles with clipPath or maskImage', () => {
    const style = getErrorOverlayStyle('소', ['ㅅ'], 'ㅗ');
    expect(Boolean(style.clipPath || style.maskImage)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  assembleHangul,
  decomposeHangulChar,
  decomposeText,
  getMorphingDisplayChar,
} from './hangul';

describe('decomposeHangulChar', () => {
  it('decomposes 2-stroke syllables (Stage 1-A)', () => {
    expect(decomposeHangulChar('로')).toEqual(['ㄹ', 'ㅗ']);
    expect(decomposeHangulChar('러')).toEqual(['ㄹ', 'ㅓ']);
    expect(decomposeHangulChar('호')).toEqual(['ㅎ', 'ㅗ']);
    expect(decomposeHangulChar('허')).toEqual(['ㅎ', 'ㅓ']);
  });

  it('decomposes 3-stroke syllables with jongseong (Stage 1-B / 2-B)', () => {
    expect(decomposeHangulChar('롤')).toEqual(['ㄹ', 'ㅗ', 'ㄹ']);
    expect(decomposeHangulChar('헐')).toEqual(['ㅎ', 'ㅓ', 'ㄹ']);
    expect(decomposeHangulChar('홀')).toEqual(['ㅎ', 'ㅗ', 'ㄹ']);
    expect(decomposeHangulChar('난')).toEqual(['ㄴ', 'ㅏ', 'ㄴ']);
  });

  it('decomposes complex vowels and complex jongseong (Stage 4~5)', () => {
    expect(decomposeHangulChar('외')).toEqual(['ㅇ', 'ㅗ', 'ㅣ']);
    expect(decomposeHangulChar('왜')).toEqual(['ㅇ', 'ㅗ', 'ㅐ']);
    expect(decomposeHangulChar('원')).toEqual(['ㅇ', 'ㅜ', 'ㅓ', 'ㄴ']);
    expect(decomposeHangulChar('광')).toEqual(['ㄱ', 'ㅗ', 'ㅏ', 'ㅇ']);
    expect(decomposeHangulChar('닭')).toEqual(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ']);
    expect(decomposeHangulChar('없')).toEqual(['ㅇ', 'ㅓ', 'ㅂ', 'ㅅ']);
  });

  it('handles double consonants, standalone jamo, non-hangul, and empty input', () => {
    expect(decomposeHangulChar('꽃')).toEqual(['ㄲ', 'ㅗ', 'ㅊ']);
    expect(decomposeHangulChar('ㅘ')).toEqual(['ㅗ', 'ㅏ']);
    expect(decomposeHangulChar('ㄺ')).toEqual(['ㄹ', 'ㄱ']);
    expect(decomposeHangulChar('ㄱ')).toEqual(['ㄱ']);
    expect(decomposeHangulChar('A')).toEqual(['A']);
    expect(decomposeHangulChar('')).toEqual([]);
  });
});

describe('decomposeText', () => {
  it('decomposes multi-syllable words', () => {
    expect(decomposeText('나무')).toEqual(['ㄴ', 'ㅏ', 'ㅁ', 'ㅜ']);
    expect(decomposeText('꼬마')).toEqual(['ㄲ', 'ㅗ', 'ㅁ', 'ㅏ']);
  });
});

describe('assembleHangul', () => {
  it('handles empty and single jamo inputs', () => {
    expect(assembleHangul([])).toBe('');
    expect(assembleHangul(['ㅎ'])).toBe('ㅎ');
    expect(assembleHangul(['ㅓ'])).toBe('ㅓ');
    expect(assembleHangul(['ㅗ', 'ㅏ'])).toBe('ㅘ');
  });

  it('assembles progressive strokes into syllables', () => {
    expect(assembleHangul(['ㅎ', 'ㅓ'])).toBe('허');
    expect(assembleHangul(['ㅎ', 'ㅓ', 'ㄹ'])).toBe('헐');
    expect(assembleHangul(['ㅇ', 'ㅗ', 'ㅐ'])).toBe('왜');
    expect(assembleHangul(['ㄱ', 'ㅗ', 'ㅏ', 'ㅇ'])).toBe('광');
    expect(assembleHangul(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ'])).toBe('닭');
  });

  it('handles multi-syllable sequences and liaison', () => {
    expect(assembleHangul(['ㅎ', 'ㅏ', 'ㄴ', 'ㄱ', 'ㅡ', 'ㄹ'])).toBe('한글');
    expect(assembleHangul(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ', 'ㅇ', 'ㅣ'])).toBe('닭이');
    expect(assembleHangul(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ', 'ㅣ'])).toBe('달기');
    expect(assembleHangul(['ㄱ', 'ㅏ', 'ㄸ', 'ㅏ'])).toBe('가따');
  });

  it('round-trips all curriculum syllables cleanly', () => {
    const samples = [
      '로', '러', '호', '허', '롤', '헐', '홀', '럴',
      '나', '노', '너', '라', '하', '날', '널', '논', '난', '할', '한',
      '미', '니', '오', '리', '어', '아', '이',
      '고', '서', '거', '효', '겨', '려', '외', '왜', '워',
      '왕', '원', '광', '달', '별', '봄', '곰', '나무', '닭', '꽃',
    ];
    for (const sample of samples) {
      expect(assembleHangul(decomposeText(sample))).toBe(sample);
    }
  });
});

describe('getMorphingDisplayChar', () => {
  it('returns progressive morphing characters per stroke count', () => {
    expect(getMorphingDisplayChar('헐', 0)).toBe('');
    expect(getMorphingDisplayChar('헐', 1)).toBe('ㅎ');
    expect(getMorphingDisplayChar('헐', 2)).toBe('허');
    expect(getMorphingDisplayChar('헐', 3)).toBe('헐');

    expect(getMorphingDisplayChar('광', 0)).toBe('');
    expect(getMorphingDisplayChar('광', 1)).toBe('ㄱ');
    expect(getMorphingDisplayChar('광', 2)).toBe('고');
    expect(getMorphingDisplayChar('광', 3)).toBe('과');
    expect(getMorphingDisplayChar('광', 4)).toBe('광');
  });
});

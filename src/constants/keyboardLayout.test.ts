import { describe, expect, it } from 'vitest';
import {
  getKeyLookupByJamo,
  KEYBOARD_SSOT,
  THEME_PALETTE,
} from './keyboardLayout';

describe('keyboardLayout SSOT', () => {
  it('defines all 4 macaron theme colors and skin base', () => {
    expect(THEME_PALETTE.pinky).toBe('#BDE0FE');
    expect(THEME_PALETTE.ring).toBe('#B7E4C7');
    expect(THEME_PALETTE.middle).toBe('#FFD166');
    expect(THEME_PALETTE.index).toBe('#FF9B85');
    expect(THEME_PALETTE.skin).toBe('#fdd9c1');
  });

  it('marks F and J as home positions with index fingers', () => {
    expect(KEYBOARD_SSOT.KeyF.isHomePosition).toBe(true);
    expect(KEYBOARD_SSOT.KeyF.finger).toBe('left_index');
    expect(KEYBOARD_SSOT.KeyF.charKo).toBe('ㄹ');

    expect(KEYBOARD_SSOT.KeyJ.isHomePosition).toBe(true);
    expect(KEYBOARD_SSOT.KeyJ.finger).toBe('right_index');
    expect(KEYBOARD_SSOT.KeyJ.charKo).toBe('ㅓ');
  });

  it('maps Backspace to right_pinky on row 1', () => {
    expect(KEYBOARD_SSOT.Backspace.finger).toBe('right_pinky');
    expect(KEYBOARD_SSOT.Backspace.row).toBe(1);
    expect(KEYBOARD_SSOT.Backspace.colorGroup).toBe('pinky');
  });

  it('resolves all basic and shifted Korean jamo lookups', () => {
    const basic = ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ', 'ㄱ', 'ㅅ', 'ㅂ', 'ㅈ', 'ㄷ'];
    for (const jamo of basic) {
      const lookup = getKeyLookupByJamo(jamo);
      expect(lookup).toBeDefined();
      expect(lookup?.needsShift).toBe(false);
    }

    const shifted = ['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ', 'ㅒ', 'ㅖ'];
    for (const jamo of shifted) {
      const lookup = getKeyLookupByJamo(jamo);
      expect(lookup).toBeDefined();
      expect(lookup?.needsShift).toBe(true);
    }

    expect(getKeyLookupByJamo('ㄲ')?.shiftSide).toBe('right');
    expect(getKeyLookupByJamo('ㅒ')?.shiftSide).toBe('left');
    expect(getKeyLookupByJamo('!')?.config.code).toBe('Digit1');
    expect(getKeyLookupByJamo('!')?.shiftSide).toBe('right');
    expect(getKeyLookupByJamo('?')?.config.code).toBe('Slash');
    expect(getKeyLookupByJamo('?')?.shiftSide).toBe('left');
  });
});

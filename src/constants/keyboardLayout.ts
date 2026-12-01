/**
 * 키보드-손가락 단일 진실 공급원(SSOT) 매핑 테이블 (TECH_SPEC v1.2)
 * 물리 키(KeyboardEvent.code) ↔ 한글 두벌식 자모 ↔ 손가락 10개(FingerId) ↔ 4색 소프트 마카롱 토큰
 */

export type Hand = 'left' | 'right';
export type FingerType = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';
export type FingerId = `${Hand}_${FingerType}`;

export type ColorGroup = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

/** 시안 3-3 소프트 마카롱 톤 팔레트 */
export const THEME_PALETTE = {
  skin: '#fdd9c1',       // 베이스 살구색 (opacity 0.82)
  skinStroke: '#e2b99e', // 테두리 스트로크 (width 3.5)
  pinky: '#BDE0FE',      // 스카이 미스트 (새끼손가락)
  ring: '#B7E4C7',       // 세이지 민트 (약지손가락)
  middle: '#FFD166',     // 허니 망고 (중지손가락)
  index: '#FF9B85',      // 피치 블라썸 (검지손가락)
  thumb: '#fdd9c1',      // 기본 베이스 (스페이스바)
} as const;

export interface KeyConfig {
  code: string;             // 'KeyF', 'KeyJ' (KeyboardEvent.code)
  charKo: string;           // 'ㄹ', 'ㅓ'
  charKoShift?: string;     // 'ㅃ', 'ㅉ' 등 쌍자음 / ㅒ, ㅖ
  charShift?: string;       // '!', '@' 등 숫자열 Shift 기호
  charEn: string;           // 'F', 'J'
  row: 1 | 2 | 3 | 4;       // 1: 숫자열, 2: 윗줄, 3: 기본줄, 4: 아랫줄
  finger: FingerId;         // 'left_index', 'right_index'
  colorGroup: ColorGroup;   // 'index'
  isHomePosition?: boolean; // F, J 돌기 여부 (true)
}

export const KEYBOARD_SSOT: Readonly<Record<string, KeyConfig>> = {
  // Row 1: 숫자열 & Backspace
  Digit1: { code: 'Digit1', charKo: '1', charShift: '!', charEn: '1', row: 1, finger: 'left_pinky', colorGroup: 'pinky' },
  Digit2: { code: 'Digit2', charKo: '2', charShift: '@', charEn: '2', row: 1, finger: 'left_ring', colorGroup: 'ring' },
  Digit3: { code: 'Digit3', charKo: '3', charShift: '#', charEn: '3', row: 1, finger: 'left_middle', colorGroup: 'middle' },
  Digit4: { code: 'Digit4', charKo: '4', charShift: '$', charEn: '4', row: 1, finger: 'left_index', colorGroup: 'index' },
  Digit5: { code: 'Digit5', charKo: '5', charShift: '%', charEn: '5', row: 1, finger: 'left_index', colorGroup: 'index' },
  Digit6: { code: 'Digit6', charKo: '6', charShift: '^', charEn: '6', row: 1, finger: 'right_index', colorGroup: 'index' },
  Digit7: { code: 'Digit7', charKo: '7', charShift: '&', charEn: '7', row: 1, finger: 'right_index', colorGroup: 'index' },
  Digit8: { code: 'Digit8', charKo: '8', charShift: '*', charEn: '8', row: 1, finger: 'right_middle', colorGroup: 'middle' },
  Digit9: { code: 'Digit9', charKo: '9', charShift: '(', charEn: '9', row: 1, finger: 'right_ring', colorGroup: 'ring' },
  Digit0: { code: 'Digit0', charKo: '0', charShift: ')', charEn: '0', row: 1, finger: 'right_pinky', colorGroup: 'pinky' },
  Minus: { code: 'Minus', charKo: '-', charShift: '_', charEn: '-', row: 1, finger: 'right_pinky', colorGroup: 'pinky' },
  Equal: { code: 'Equal', charKo: '=', charShift: '+', charEn: '=', row: 1, finger: 'right_pinky', colorGroup: 'pinky' },
  Backspace: { code: 'Backspace', charKo: '지우개', charEn: 'BS', row: 1, finger: 'right_pinky', colorGroup: 'pinky' },

  // Row 2: 윗줄 (QWERTY + [ ] \)
  KeyQ: { code: 'KeyQ', charKo: 'ㅂ', charKoShift: 'ㅃ', charEn: 'Q', row: 2, finger: 'left_pinky', colorGroup: 'pinky' },
  KeyW: { code: 'KeyW', charKo: 'ㅈ', charKoShift: 'ㅉ', charEn: 'W', row: 2, finger: 'left_ring', colorGroup: 'ring' },
  KeyE: { code: 'KeyE', charKo: 'ㄷ', charKoShift: 'ㄸ', charEn: 'E', row: 2, finger: 'left_middle', colorGroup: 'middle' },
  KeyR: { code: 'KeyR', charKo: 'ㄱ', charKoShift: 'ㄲ', charEn: 'R', row: 2, finger: 'left_index', colorGroup: 'index' },
  KeyT: { code: 'KeyT', charKo: 'ㅅ', charKoShift: 'ㅆ', charEn: 'T', row: 2, finger: 'left_index', colorGroup: 'index' },
  KeyY: { code: 'KeyY', charKo: 'ㅛ', charEn: 'Y', row: 2, finger: 'right_index', colorGroup: 'index' },
  KeyU: { code: 'KeyU', charKo: 'ㅕ', charEn: 'U', row: 2, finger: 'right_index', colorGroup: 'index' },
  KeyI: { code: 'KeyI', charKo: 'ㅑ', charEn: 'I', row: 2, finger: 'right_middle', colorGroup: 'middle' },
  KeyO: { code: 'KeyO', charKo: 'ㅐ', charKoShift: 'ㅒ', charEn: 'O', row: 2, finger: 'right_ring', colorGroup: 'ring' },
  KeyP: { code: 'KeyP', charKo: 'ㅔ', charKoShift: 'ㅖ', charEn: 'P', row: 2, finger: 'right_pinky', colorGroup: 'pinky' },
  BracketLeft: { code: 'BracketLeft', charKo: '[', charShift: '{', charEn: '[', row: 2, finger: 'right_pinky', colorGroup: 'pinky' },
  BracketRight: { code: 'BracketRight', charKo: ']', charShift: '}', charEn: ']', row: 2, finger: 'right_pinky', colorGroup: 'pinky' },
  Backslash: { code: 'Backslash', charKo: '\\', charShift: '|', charEn: '\\', row: 2, finger: 'right_pinky', colorGroup: 'pinky' },

  // Row 3: 기본 줄 (Home Row + ' + Enter)
  KeyA: { code: 'KeyA', charKo: 'ㅁ', charEn: 'A', row: 3, finger: 'left_pinky', colorGroup: 'pinky' },
  KeyS: { code: 'KeyS', charKo: 'ㄴ', charEn: 'S', row: 3, finger: 'left_ring', colorGroup: 'ring' },
  KeyD: { code: 'KeyD', charKo: 'ㅇ', charEn: 'D', row: 3, finger: 'left_middle', colorGroup: 'middle' },
  KeyF: { code: 'KeyF', charKo: 'ㄹ', charEn: 'F', row: 3, finger: 'left_index', colorGroup: 'index', isHomePosition: true },
  KeyG: { code: 'KeyG', charKo: 'ㅎ', charEn: 'G', row: 3, finger: 'left_index', colorGroup: 'index' },
  KeyH: { code: 'KeyH', charKo: 'ㅗ', charEn: 'H', row: 3, finger: 'right_index', colorGroup: 'index' },
  KeyJ: { code: 'KeyJ', charKo: 'ㅓ', charEn: 'J', row: 3, finger: 'right_index', colorGroup: 'index', isHomePosition: true },
  KeyK: { code: 'KeyK', charKo: 'ㅏ', charEn: 'K', row: 3, finger: 'right_middle', colorGroup: 'middle' },
  KeyL: { code: 'KeyL', charKo: 'ㅣ', charEn: 'L', row: 3, finger: 'right_ring', colorGroup: 'ring' },
  Semicolon: { code: 'Semicolon', charKo: ';', charShift: ':', charEn: ';', row: 3, finger: 'right_pinky', colorGroup: 'pinky' },
  Quote: { code: 'Quote', charKo: "'", charShift: '"', charEn: "'", row: 3, finger: 'right_pinky', colorGroup: 'pinky' },
  Enter: { code: 'Enter', charKo: '엔터', charEn: 'Enter', row: 3, finger: 'right_pinky', colorGroup: 'pinky' },

  // Row 4: 아랫줄 (Shift + Z../ + Shift) & 스페이스
  ShiftLeft: { code: 'ShiftLeft', charKo: '시프트 ⇧', charEn: 'Shift', row: 4, finger: 'left_pinky', colorGroup: 'pinky' },
  KeyZ: { code: 'KeyZ', charKo: 'ㅋ', charEn: 'Z', row: 4, finger: 'left_pinky', colorGroup: 'pinky' },
  KeyX: { code: 'KeyX', charKo: 'ㅌ', charEn: 'X', row: 4, finger: 'left_ring', colorGroup: 'ring' },
  KeyC: { code: 'KeyC', charKo: 'ㅊ', charEn: 'C', row: 4, finger: 'left_middle', colorGroup: 'middle' },
  KeyV: { code: 'KeyV', charKo: 'ㅍ', charEn: 'V', row: 4, finger: 'left_index', colorGroup: 'index' },
  KeyB: { code: 'KeyB', charKo: 'ㅠ', charEn: 'B', row: 4, finger: 'left_index', colorGroup: 'index' },
  KeyN: { code: 'KeyN', charKo: 'ㅜ', charEn: 'N', row: 4, finger: 'right_index', colorGroup: 'index' },
  KeyM: { code: 'KeyM', charKo: 'ㅡ', charEn: 'M', row: 4, finger: 'right_index', colorGroup: 'index' },
  Comma: { code: 'Comma', charKo: ',', charShift: '<', charEn: ',', row: 4, finger: 'right_middle', colorGroup: 'middle' },
  Period: { code: 'Period', charKo: '.', charShift: '>', charEn: '.', row: 4, finger: 'right_ring', colorGroup: 'ring' },
  Slash: { code: 'Slash', charKo: '/', charShift: '?', charEn: '/', row: 4, finger: 'right_pinky', colorGroup: 'pinky' },
  ShiftRight: { code: 'ShiftRight', charKo: '시프트 ⇧', charEn: 'Shift', row: 4, finger: 'right_pinky', colorGroup: 'pinky' },

  // 엄지 스페이스
  Space: { code: 'Space', charKo: ' ', charEn: ' ', row: 4, finger: 'right_thumb', colorGroup: 'thumb' },
};

/** 가상 키보드 렌더링용 행별 키 코드 배열 */
export const KEYBOARD_ROWS = {
  row1: [
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
    'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0',
    'Minus', 'Equal', 'Backspace',
  ],
  row2: [
    'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT',
    'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP',
    'BracketLeft', 'BracketRight', 'Backslash',
  ],
  row3: [
    'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG',
    'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon',
    'Quote', 'Enter',
  ],
  row4: [
    'ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB',
    'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'ShiftRight',
  ],
  spaceRow: ['Space'],
} as const;

export interface JamoKeyLookup {
  config: KeyConfig;
  needsShift: boolean;
  shiftSide?: 'left' | 'right';
}

function getContralateralShiftSide(finger: FingerId): 'left' | 'right' {
  return finger.startsWith('left_') ? 'right' : 'left';
}

const NON_CHAR_KEYS = new Set(['Backspace', 'Enter', 'ShiftLeft', 'ShiftRight']);
const jamoLookupMap = new Map<string, JamoKeyLookup>();
for (const config of Object.values(KEYBOARD_SSOT)) {
  if (NON_CHAR_KEYS.has(config.code)) continue;
  jamoLookupMap.set(config.charKo, { config, needsShift: false });
  if (config.charKoShift) {
    jamoLookupMap.set(config.charKoShift, {
      config,
      needsShift: true,
      shiftSide: getContralateralShiftSide(config.finger),
    });
  }
  if (config.charShift) {
    jamoLookupMap.set(config.charShift, {
      config,
      needsShift: true,
      shiftSide: getContralateralShiftSide(config.finger),
    });
  }
}

/**
 * 한글 자모(또는 공백)에 해당하는 물리 키 메타데이터와 Shift 필요 여부를 반환합니다.
 */
export function getKeyLookupByJamo(jamo: string): JamoKeyLookup | undefined {
  return jamoLookupMap.get(jamo);
}

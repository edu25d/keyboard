import { type CSSProperties } from 'react';
import squirrelStickerImg from '../assets/themes/squirrel_sticker.jpg';
import woodTextureImg from '../assets/themes/wood_texture.jpg';
import { type ColorGroup, THEME_PALETTE } from './keyboardLayout';

export type KeyboardThemeId =
  | 'macaron'
  | 'acorn-forest'
  | 'starry-night'
  | 'strawberry-jelly';

export interface KeyboardThemeBorderTokens {
  prepared: string;
  target: string;
  ring: string;
}

export interface KeyboardThemeConfig {
  id: KeyboardThemeId;
  name: string;
  emoji: string;
  description: string;
  /** 상점 정식 도입 시 해금에 필요한 도토리 개수(프로토타입에서는 모두 미리보기 가능) */
  acornCost: number;
  isDark?: boolean;
  /** 네온 글로우 스타일 (어두운 배경 위 발광 테두리/텍스트) */
  isNeon?: boolean;
  /** 키캡 배경 불투명 처리 (우드 텍스처 등이 키캡 뒤로 비치지 않도록 함) */
  opaqueKeyCaps?: boolean;
  /** 키보드 외곽 하우징 스타일 */
  frameClass: string;
  /** 키보드 외곽 하우징 인라인 스타일 (배경 텍스처 등) */
  frameStyle?: CSSProperties;
  /** 키보드 우측 하단 장식 스티커 이미지 */
  stickerImage?: string;
  /** 키캡 추가 클래스 (입체 립, 둥글기 등) */
  keyCapExtraClass: string;
  /** 기본 비강조 키캡 테두리 클래스 */
  defaultBorderClass: string;
  /** F/J 홈 포지션 돌기 색상 클래스 */
  homeBumpClass: string;
  /** 한글 기본 각인 텍스트 색상 클래스 */
  primaryTextClass: string;
  /** Shift 강조 시 한글 기본 각인 텍스트 색상 클래스 */
  primaryMutedTextClass: string;
  /** 영문 보조 각인 텍스트 색상 클래스 */
  secondaryTextClass: string;
  /** 우측 상단 기본 Shift 기호 텍스트 색상 클래스 */
  shiftTextClass: string;
  /** 손가락 그룹별 키캡 배경색 */
  palette: Record<ColorGroup, string>;
  /** 손가락 그룹별 준비/목표 테두리 및 링 색상 */
  borderPalette: Record<ColorGroup, KeyboardThemeBorderTokens>;
  /** 테마 선택 카드 미리보기용 대표 색상 4개 */
  previewSwatches: readonly [string, string, string, string];
}

export const KEYBOARD_THEMES: Readonly<Record<KeyboardThemeId, KeyboardThemeConfig>> = {
  macaron: {
    id: 'macaron',
    name: '소프트 마카롱',
    emoji: '🧁',
    description: '기본 파스텔 톤으로 손가락 구역이 한눈에 보여요.',
    acornCost: 0,
    frameClass:
      'rounded-2xl bg-white/90 backdrop-blur-sm border border-slate-200/90 shadow-md',
    keyCapExtraClass: 'rounded-xl border-2 shadow-sm',
    defaultBorderClass: 'border-white/80',
    homeBumpClass: 'bg-slate-800',
    primaryTextClass: 'text-slate-800',
    primaryMutedTextClass: 'text-slate-700/60',
    secondaryTextClass: 'text-slate-500',
    shiftTextClass: 'text-slate-500/80',
    palette: {
      index: THEME_PALETTE.index,
      middle: THEME_PALETTE.middle,
      ring: THEME_PALETTE.ring,
      pinky: THEME_PALETTE.pinky,
      thumb: THEME_PALETTE.thumb,
    },
    borderPalette: {
      index: {
        prepared: '#F78C72',
        target: '#E85D3F',
        ring: 'rgba(232, 93, 63, 0.25)',
      },
      middle: {
        prepared: '#EAB33A',
        target: '#C98A00',
        ring: 'rgba(201, 138, 0, 0.25)',
      },
      ring: {
        prepared: '#68C28B',
        target: '#2E9E63',
        ring: 'rgba(46, 158, 99, 0.25)',
      },
      pinky: {
        prepared: '#72B5F5',
        target: '#2B82E0',
        ring: 'rgba(43, 130, 224, 0.25)',
      },
      thumb: {
        prepared: '#E0A379',
        target: '#C27442',
        ring: 'rgba(194, 116, 66, 0.25)',
      },
    },
    previewSwatches: ['#FF9B85', '#FFD166', '#B7E4C7', '#BDE0FE'],
  },

  'acorn-forest': {
    id: 'acorn-forest',
    name: '도토리 숲 원목',
    emoji: '🌰',
    description: '따뜻한 원목 프레임에 나뭇잎·도토리 색감의 키캡이에요.',
    acornCost: 5,
    opaqueKeyCaps: true,
    frameClass:
      'rounded-3xl bg-amber-100 border-2 border-amber-700/40 shadow-[0_10px_24px_rgba(120,53,15,0.2)]',
    frameStyle: {
      backgroundImage: `linear-gradient(to bottom, rgba(254, 243, 199, 0.35), rgba(253, 230, 138, 0.35)), url(${woodTextureImg})`,
      backgroundSize: 'cover, 320px auto',
      backgroundRepeat: 'no-repeat, repeat',
    },
    stickerImage: squirrelStickerImg,
    keyCapExtraClass:
      'rounded-xl border-2 border-b-4 shadow-[0_2px_0_rgba(120,53,15,0.22)]',
    defaultBorderClass: 'border-amber-900/20',
    homeBumpClass: 'bg-amber-950',
    primaryTextClass: 'text-amber-950',
    primaryMutedTextClass: 'text-amber-900/55',
    secondaryTextClass: 'text-amber-800/75',
    shiftTextClass: 'text-amber-800/75',
    palette: {
      index: '#E9967A',
      middle: '#E9C46A',
      ring: '#A3C9A8',
      pinky: '#9BB7D4',
      thumb: '#DEB887',
    },
    borderPalette: {
      index: {
        prepared: '#C86D51',
        target: '#9C4221',
        ring: 'rgba(156, 66, 33, 0.36)',
      },
      middle: {
        prepared: '#C69C3A',
        target: '#976B0D',
        ring: 'rgba(151, 107, 13, 0.36)',
      },
      ring: {
        prepared: '#689F73',
        target: '#3B7A47',
        ring: 'rgba(59, 122, 71, 0.36)',
      },
      pinky: {
        prepared: '#6488AE',
        target: '#345B84',
        ring: 'rgba(52, 91, 132, 0.36)',
      },
      thumb: {
        prepared: '#B68952',
        target: '#855825',
        ring: 'rgba(133, 88, 37, 0.36)',
      },
    },
    previewSwatches: ['#E9967A', '#E9C46A', '#A3C9A8', '#DEB887'],
  },

  'starry-night': {
    id: 'starry-night',
    name: '반짝 밤하늘',
    emoji: '🌙',
    description: '어두운 밤하늘 위에 화사한 네온 키캡이 반짝여요.',
    acornCost: 10,
    isDark: true,
    isNeon: true,
    frameClass:
      'rounded-2xl bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 border-2 border-cyan-400/50 shadow-[0_0_28px_rgba(56,189,248,0.28),0_12px_30px_rgba(15,23,42,0.6)]',
    keyCapExtraClass:
      'rounded-xl border-2 border-b-4',
    defaultBorderClass: 'border-cyan-300/40',
    homeBumpClass: 'bg-amber-300 shadow-[0_0_8px_#FCD34D]',
    primaryTextClass: 'text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]',
    primaryMutedTextClass: 'text-slate-200/70',
    secondaryTextClass: 'text-cyan-100/90 drop-shadow-[0_0_4px_rgba(165,243,252,0.5)]',
    shiftTextClass: 'text-cyan-100/90',
    palette: {
      index: '#FF4D94',
      middle: '#FFD600',
      ring: '#00F5A0',
      pinky: '#38BDF8',
      thumb: '#C084FC',
    },
    borderPalette: {
      index: {
        prepared: '#FF85B8',
        target: '#FFF0F6',
        ring: 'rgba(255, 77, 148, 0.65)',
      },
      middle: {
        prepared: '#FFE55C',
        target: '#FEF9C3',
        ring: 'rgba(255, 214, 0, 0.65)',
      },
      ring: {
        prepared: '#5CFFBE',
        target: '#D1FAE5',
        ring: 'rgba(0, 245, 160, 0.65)',
      },
      pinky: {
        prepared: '#7DD3FC',
        target: '#E0F2FE',
        ring: 'rgba(56, 189, 248, 0.65)',
      },
      thumb: {
        prepared: '#D8B4FE',
        target: '#F3E8FF',
        ring: 'rgba(192, 132, 252, 0.65)',
      },
    },
    previewSwatches: ['#0F172A', '#FF4D94', '#00F5A0', '#38BDF8'],
  },

  'strawberry-jelly': {
    id: 'strawberry-jelly',
    name: '딸기우유 젤리',
    emoji: '🍓',
    description: '말랑말랑 둥근 젤리 키캡과 상큼한 크림 프레임이에요.',
    acornCost: 15,
    frameClass:
      'rounded-[28px] bg-gradient-to-b from-rose-50 via-pink-50/95 to-rose-100/90 border-2 border-rose-200 shadow-[0_10px_24px_rgba(244,63,94,0.14)]',
    keyCapExtraClass:
      'rounded-2xl border-2 border-b-[5px] shadow-[0_3px_0_rgba(244,114,182,0.28)]',
    defaultBorderClass: 'border-white/95',
    homeBumpClass: 'bg-rose-700',
    primaryTextClass: 'text-rose-950',
    primaryMutedTextClass: 'text-rose-900/55',
    secondaryTextClass: 'text-rose-700/75',
    shiftTextClass: 'text-rose-700/75',
    palette: {
      index: '#FF9EAA',
      middle: '#FFD6A5',
      ring: '#CAFFBF',
      pinky: '#BDB2FF',
      thumb: '#FFC6FF',
    },
    borderPalette: {
      index: {
        prepared: '#FB6F92',
        target: '#E11D48',
        ring: 'rgba(225, 29, 72, 0.25)',
      },
      middle: {
        prepared: '#F4A261',
        target: '#D97706',
        ring: 'rgba(217, 119, 6, 0.25)',
      },
      ring: {
        prepared: '#52B788',
        target: '#15803D',
        ring: 'rgba(21, 128, 61, 0.25)',
      },
      pinky: {
        prepared: '#8B5CF6',
        target: '#6D28D9',
        ring: 'rgba(109, 40, 217, 0.25)',
      },
      thumb: {
        prepared: '#EC4899',
        target: '#BE185D',
        ring: 'rgba(190, 24, 93, 0.25)',
      },
    },
    previewSwatches: ['#FF9EAA', '#FFD6A5', '#CAFFBF', '#BDB2FF'],
  },
};

export const KEYBOARD_THEME_LIST: readonly KeyboardThemeConfig[] = [
  KEYBOARD_THEMES.macaron,
  KEYBOARD_THEMES['acorn-forest'],
  KEYBOARD_THEMES['starry-night'],
  KEYBOARD_THEMES['strawberry-jelly'],
];

const THEME_STORAGE_KEY = 'komataja_keyboard_theme_v1';

export function loadKeyboardThemeId(): KeyboardThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw && raw in KEYBOARD_THEMES) {
      return raw as KeyboardThemeId;
    }
  } catch {
    // localStorage unavailable (e.g. SSR/test)
  }
  return 'macaron';
}

export function saveKeyboardThemeId(themeId: KeyboardThemeId): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // ignore storage errors
  }
}

export type AppFontId = 'nanum' | 'singleday' | 'okdandan' | 'badasseugi';

export interface AppFontConfig {
  id: AppFontId;
  name: string;
  emoji: string;
  description: string;
  acornCost: number;
  fontFamily: string;
  /** 나눔고딕 대비 시각적 글자 크기 보정 배율 */
  fontScale: number;
  sampleText: string;
}

export const APP_FONTS: Readonly<Record<AppFontId, AppFontConfig>> = {
  nanum: {
    id: 'nanum',
    name: '나눔고딕',
    emoji: '📖',
    description: '또박또박 읽기 쉬운 기본 고딕 글꼴이에요.',
    acornCost: 0,
    fontFamily: '"Nanum Gothic", ui-sans-serif, system-ui, sans-serif',
    fontScale: 1,
    sampleText: '가나다라 다람쥐 🌰',
  },
  singleday: {
    id: 'singleday',
    name: 'DX 싱글데이',
    emoji: '💝',
    description: '아기자기한 손글씨에 귀여운 하트 포인트가 있어요.',
    acornCost: 10,
    fontFamily: '"Single Day", "Nanum Gothic", ui-sans-serif, sans-serif',
    fontScale: 1.16,
    sampleText: '가나다라 다람쥐 🌰',
  },
  okdandan: {
    id: 'okdandan',
    name: 'OK단단체',
    emoji: '🧱',
    description: '단단하고 큼직한 블록 느낌의 개성 있는 글꼴이에요.',
    acornCost: 8,
    fontFamily: '"OkDanDan", "Nanum Gothic", ui-sans-serif, sans-serif',
    fontScale: 1.04,
    sampleText: '가나다라 다람쥐 🌰',
  },
  badasseugi: {
    id: 'badasseugi',
    name: '학교안심 받아쓰기',
    emoji: '📝',
    description: '공책에 또박또박 받아쓰기 하듯 반듯한 글꼴이에요.',
    acornCost: 10,
    fontFamily: '"Hakgyoansim Badasseugi", "Nanum Gothic", ui-sans-serif, sans-serif',
    fontScale: 1.12,
    sampleText: '가나다라 다람쥐 🌰',
  },
};

export const APP_FONT_LIST: readonly AppFontConfig[] = [
  APP_FONTS.nanum,
  APP_FONTS.singleday,
  APP_FONTS.okdandan,
  APP_FONTS.badasseugi,
];

const FONT_STORAGE_KEY = 'komataja_app_font_v1';

export function loadAppFontId(): AppFontId {
  try {
    const raw = window.localStorage.getItem(FONT_STORAGE_KEY);
    if (raw === 'jua') return 'singleday';
    if (raw === 'gaegu' || raw === 'dohyeon' || raw === 'jalnan') {
      return 'okdandan';
    }
    if (raw === 'gowun') return 'badasseugi';
    if (raw && raw in APP_FONTS) {
      return raw as AppFontId;
    }
  } catch {
    // ignore
  }
  return 'nanum';
}

export function saveAppFontId(fontId: AppFontId): void {
  try {
    window.localStorage.setItem(FONT_STORAGE_KEY, fontId);
  } catch {
    // ignore
  }
}

const UI_TEXT_TOKENS_REM: ReadonlyArray<readonly [string, number]> = [
  ['--text-xs', 0.75],
  ['--text-sm', 0.875],
  ['--text-base', 1],
];

const DISPLAY_TEXT_TOKENS_REM: ReadonlyArray<readonly [string, number]> = [
  ['--text-lg', 1.125],
  ['--text-xl', 1.25],
  ['--text-2xl', 1.5],
  ['--text-3xl', 1.875],
  ['--text-4xl', 2.25],
];

export function applyAppFont(fontId: AppFontId): void {
  const font = APP_FONTS[fontId] ?? APP_FONTS.nanum;
  if (typeof document === 'undefined') return;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--font-sans', font.fontFamily);

  const uiScale = 1 + (font.fontScale - 1) * 0.5;
  for (const [token, baseRem] of UI_TEXT_TOKENS_REM) {
    rootStyle.setProperty(token, `${(baseRem * uiScale).toFixed(4)}rem`);
  }
  for (const [token, baseRem] of DISPLAY_TEXT_TOKENS_REM) {
    rootStyle.setProperty(
      token,
      `${(baseRem * font.fontScale).toFixed(4)}rem`,
    );
  }
}

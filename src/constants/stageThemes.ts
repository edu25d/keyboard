export type StageThemeId = 'default' | 'cozy' | 'cyber' | 'lofi';

export interface StageThemeConfig {
  id: StageThemeId;
  name: string;
  emoji: string;
  description: string;
  acornCost: number;
  isDark: boolean;
  /** 다크 배경 시 손가락 가이드 림라이트 색상 */
  handRimLightColor?: string;
  /** 다크 배경 시 손가락 쐐기(▼) 네온 림 색상 */
  wedgeAccentColor?: string;
  /** 타자 시 카드 미세 반동(Juice) 활성화 여부 */
  enableJuice: boolean;
  /** 파티클 색상 팔레트 */
  particleColors: readonly [string, string, string];
  /** 파티클 심볼 */
  particleSymbols: readonly [string, string, string];
  /** 상점 미리보기 색상 스와치 */
  previewSwatches: readonly [string, string, string, string];
}

export const STAGE_HIT_CALLOUTS: readonly string[] = [
  '좋아!',
  '잘했어!',
  '그렇지!',
];

export const STAGE_THEMES: Readonly<Record<StageThemeId, StageThemeConfig>> = {
  default: {
    id: 'default',
    name: '기본 화이트',
    emoji: '⚪',
    description: '깔끔하고 눈이 편안한 기본 흰색 배경이에요.',
    acornCost: 0,
    isDark: false,
    enableJuice: false,
    particleColors: ['#10b981', '#facc15', '#38bdf8'],
    particleSymbols: ['✦', '•', '✨'],
    previewSwatches: ['#FFFFFF', '#FACC15', '#10B981', '#E2E8F0'],
  },
  cozy: {
    id: 'cozy',
    name: '코지 서재 & 만년필',
    emoji: '📜',
    description: '한지 책상과 레터프레스 종이 카드, 금빛 잉크 방울이 어우러져요.',
    acornCost: 15,
    isDark: false,
    enableJuice: true,
    particleColors: ['#d97706', '#0f766e', '#f59e0b'],
    particleSymbols: ['✦', '•', '🍂'],
    previewSwatches: ['#FBF7EF', '#92400E', '#FEF3C7', '#D6B892'],
  },
  cyber: {
    id: 'cyber',
    name: '네온 사이버 그리드',
    emoji: '⚡',
    description: '네온 그리드와 다크 글래스 카드, 시안·마젠타 스파크가 터져요.',
    acornCost: 20,
    isDark: true,
    handRimLightColor: 'rgba(34, 211, 238, 0.45)',
    wedgeAccentColor: '#22D3EE',
    enableJuice: true,
    particleColors: ['#22d3ee', '#ec4899', '#a855f7'],
    particleSymbols: ['⚡', '◆', '▪'],
    previewSwatches: ['#090D1F', '#22D3EE', '#EC4899', '#1E1B4B'],
  },
  lofi: {
    id: 'lofi',
    name: 'Lo-Fi 야경 & 비트',
    emoji: '🎧',
    description: '야경 위 이퀄라이저와 비트 패드 카드, 음표 멜로디가 춤춰요.',
    acornCost: 25,
    isDark: true,
    handRimLightColor: 'rgba(244, 114, 182, 0.45)',
    wedgeAccentColor: '#F472B6',
    enableJuice: true,
    particleColors: ['#f472b6', '#c084fc', '#38bdf8'],
    particleSymbols: ['♪', '♫', '✦'],
    previewSwatches: ['#1F1638', '#F472B6', '#A78BFA', '#3B1D52'],
  },
};

export const STAGE_THEME_LIST: readonly StageThemeConfig[] = [
  STAGE_THEMES.default,
  STAGE_THEMES.cozy,
  STAGE_THEMES.cyber,
  STAGE_THEMES.lofi,
];

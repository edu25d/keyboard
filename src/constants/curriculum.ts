import {
  type CorrectionMode,
  type StageSetsConfig,
} from '../engine/TypingEngine';
import { decomposeText } from '../utils/hangul';
import { getKeyLookupByJamo } from './keyboardLayout';

export const MASTERY_ACCURACY_THRESHOLD = 80;

export type StageKind = 'foundation' | 'finger_pillar' | 'integration';

export interface StageDefinition {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  kind: StageKind;
  correctionMode: CorrectionMode;
  sets: StageSetsConfig;
  syllablePool: readonly string[];
  allowedKeyCodes: readonly string[];
  backspaceOnboarding?: string;
}

function deriveAllowedKeyCodes(
  syllablePool: readonly string[],
  correctionMode: CorrectionMode,
  extraCodes: readonly string[] = [],
): readonly string[] {
  const codes = new Set<string>(extraCodes);
  for (const item of syllablePool) {
    for (const jamo of decomposeText(item)) {
      const lookup = getKeyLookupByJamo(jamo);
      if (lookup) {
        codes.add(lookup.config.code);
      }
    }
  }
  if (correctionMode === 'backspace') {
    codes.add('Backspace');
  }
  return Array.from(codes);
}

function createStage(config: {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  kind: StageKind;
  correctionMode: CorrectionMode;
  sets: StageSetsConfig;
  extraCodes?: readonly string[];
  backspaceOnboarding?: string;
}): StageDefinition {
  const syllablePool = Array.from(
    new Set([
      ...config.sets.intro,
      ...config.sets.practice,
      ...(config.sets.review ?? []),
    ]),
  );

  return {
    id: config.id,
    shortLabel: config.shortLabel,
    title: config.title,
    description: config.description,
    kind: config.kind,
    correctionMode: config.correctionMode,
    sets: config.sets,
    syllablePool,
    allowedKeyCodes: deriveAllowedKeyCodes(
      syllablePool,
      config.correctionMode,
      config.extraCodes,
    ),
    backspaceOnboarding: config.backspaceOnboarding,
  };
}

function createPillarStage(config: {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  pool: readonly string[];
}): StageDefinition {
  return createStage({
    id: config.id,
    shortLabel: config.shortLabel,
    title: config.title,
    description: config.description,
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: config.pool,
      practice: config.pool,
      review: config.pool,
    },
  });
}

const STAGE1_INTRO = ['로', '러', '호', '허'] as const;
const STAGE1_PRACTICE = ['롤', '럴', '홀', '헐'] as const;

const STAGE2_INTRO = ['나', '노', '너', '라', '로', '러', '하', '호', '허'] as const;
const STAGE2_PRACTICE = [
  '난', '논', '넌', '날', '놀', '널',
  '란', '론', '런', '랄', '롤', '럴',
  '한', '혼', '헌', '할', '홀', '헐',
] as const;

const STAGE3_INTRO = [
  '미', '마', '모', '머',
  '니', '리', '히',
  '아', '어', '오', '이',
  '나', '노', '너', '라', '하',
] as const;
const STAGE3_PRACTICE = [
  '말', '맘', '만', '망', '몰', '몸', '몬', '몽',
  '남', '난', '날', '낭',
  '알', '안', '암', '앙', '얼', '언', '엄', '엉',
  '올', '온', '옴', '옹', '일', '인', '임', '잉',
  '림', '린', '릴', '링', '힘', '힌', '힐', '힝',
] as const;

const STAGE5_INTRO = [
  '외', '왜', '워', '와', '위', '의',
  '원', '완', '월', '왕', '광', '관', '권', '활', '화',
] as const;
const STAGE5_PRACTICE = [
  '달', '별', '봄', '곰', '산', '강', '숲', '길',
  '집', '책', '문', '손', '발', '눈', '입', '물', '불', '돌', '풀',
] as const;

export const CURRICULUM_STAGES: readonly StageDefinition[] = [
  // Phase 1: 가운데 줄(홈) 자리 정착 (2타 + 3타 받침 혼합, 세트별 랜덤 출제)
  createStage({
    id: '1',
    shortLabel: '1단계',
    title: '1단계 · 검지 기본 자리',
    description: '왼손 검지(ㄹ, ㅎ)와 오른손 검지(ㅗ, ㅓ)로 2타와 받침 글자를 익혀요.',
    kind: 'foundation',
    correctionMode: 'guard',
    sets: {
      intro: STAGE1_INTRO,
      practice: STAGE1_PRACTICE,
      review: [...STAGE1_INTRO, ...STAGE1_PRACTICE],
    },
  }),
  createStage({
    id: '2',
    shortLabel: '2단계',
    title: '2단계 · 약지·중지 더하기',
    description: '왼손 약지(ㄴ)와 오른손 중지(ㅏ)를 더해 2타와 받침을 함께 쳐요.',
    kind: 'foundation',
    correctionMode: 'guard',
    sets: {
      intro: STAGE2_INTRO,
      practice: STAGE2_PRACTICE,
      review: [...STAGE2_INTRO, ...STAGE2_PRACTICE],
    },
  }),
  createStage({
    id: '3',
    shortLabel: '3단계',
    title: '3단계 · 가운데 줄 완성',
    description: '가운데 줄 10키(ㅁ, ㅇ, ㅣ 포함)를 모두 사용해 글자를 완성해요.',
    kind: 'foundation',
    correctionMode: 'backspace',
    sets: {
      intro: STAGE3_INTRO,
      practice: STAGE3_PRACTICE,
      review: [...STAGE3_INTRO, ...STAGE3_PRACTICE],
    },
    extraCodes: ['Semicolon'],
  }),

  // Phase 2: 손가락 세로 기둥 격리 (각 스테이지 범위 내 가능한 글자 전체 풀에서 랜덤 출제)
  createPillarStage({
    id: '4-1',
    shortLabel: '검지1',
    title: '4-1 · [검지 집중] 가운데 ↔ 윗줄',
    description: '양손 검지만 사용해 가운데 줄과 윗줄(ㄱ, ㅅ, ㅛ, ㅕ)을 오르내려요.',
    pool: [
      '고', '거', '교', '겨', '소', '서', '쇼', '셔',
      '로', '러', '료', '려', '호', '허', '효', '혀',
      '곡', '골', '곳', '격', '걸', '것', '속', '솔', '솟',
      '석', '설', '섯', '록', '롤', '럭', '럴', '혹', '홀', '헉', '헐',
    ],
  }),
  createPillarStage({
    id: '4-2',
    shortLabel: '검지2',
    title: '4-2 · [검지 집중] 가운데 ↔ 아랫줄',
    description: '양손 검지만 사용해 아랫줄(ㅍ, ㅜ, ㅡ, ㅠ)과 받침을 연습해요.',
    pool: [
      '구', '그', '규', '수', '스', '슈', '루', '르', '류',
      '후', '흐', '휴', '포', '퍼', '푸', '프', '퓨',
      '국', '글', '굴', '긋', '숙', '술', '슬', '숲',
      '룩', '룰', '훅', '훌', '흑', '흘', '푹', '풀', '플',
    ],
  }),
  createPillarStage({
    id: '4-3',
    shortLabel: '검지3',
    title: '4-3 · [검지 집중] 위아래 모두 연습',
    description: '양손 검지 세로 구역 전체를 자유롭게 오가며 완성해요.',
    pool: [
      '고', '교', '구', '그', '서', '셔', '수', '스',
      '로', '료', '루', '르', '효', '혀', '후', '흐',
      '포', '표', '푸', '프',
      '곡', '골', '국', '글', '속', '솔', '숙', '술', '숲',
      '록', '롤', '혹', '홀', '폭', '풀',
    ],
  }),
  createPillarStage({
    id: '4-4',
    shortLabel: '중지1',
    title: '4-4 · [중지 집중] 가운데 ↔ 윗줄',
    description: '왼손 중지(ㅇ, ㄷ)만 사용해 오른손 검지·중지와 글자를 만들어요.',
    pool: [
      '오', '어', '아', '도', '더', '다',
      '옹', '엉', '앙', '얻', '동', '덩', '당', '돋',
    ],
  }),
  createPillarStage({
    id: '4-5',
    shortLabel: '중지2',
    title: '4-5 · [중지 집중] 아랫줄 (ㅊ)',
    description: '왼손 중지를 아랫줄(ㅊ)까지 내려 받침 글자를 조립해요.',
    pool: [
      '우', '으', '두', '드', '초', '처', '추', '츠',
      '웅', '응', '둥', '등', '총', '충', '층', '동', '옹',
    ],
  }),
  createPillarStage({
    id: '4-6',
    shortLabel: '중지3',
    title: '4-6 · [중지 집중] 위아래 모두 연습',
    description: '왼손 중지(ㅇ, ㄷ, ㅊ)와 오른손 검지·중지 전체를 집중 연습해요.',
    pool: [
      '차', '아', '다', '야', '요', '여', '초', '처', '추',
      '창', '양', '용', '영', '앙', '당', '동', '둥', '충',
    ],
  }),
  createPillarStage({
    id: '4-7',
    shortLabel: '약지1',
    title: '4-7 · [약지 집중] 가운데 ↔ 윗줄',
    description: '양손 약지(ㄴ, ㅈ, ㅣ, ㅐ)만 사용해 약지 감각을 깨워요.',
    pool: ['니', '내', '지', '재', '닌', '낸', '진', '잰', '짖'],
  }),
  createPillarStage({
    id: '4-8',
    shortLabel: '약지2',
    title: '4-8 · [약지 집중] 윗줄 ↔ 아랫줄',
    description: '양손 약지만으로 아랫줄(ㅌ)까지 정확하게 짚어내요.',
    pool: ['지', '재', '티', '태', '진', '잰', '틴', '탠', '짙'],
  }),
  createPillarStage({
    id: '4-9',
    shortLabel: '약지3',
    title: '4-9 · [약지 집중] 위아래 모두 연습',
    description: '양손 약지 세로 구역의 2타와 3타 받침을 흔들림 없이 쳐요.',
    pool: [
      '니', '내', '지', '재', '티', '태',
      '닌', '낸', '진', '잰', '틴', '탠', '짖', '짙',
    ],
  }),
  createPillarStage({
    id: '4-10',
    shortLabel: '새끼1',
    title: '4-10 · [새끼 집중] 양손 새끼 짝꿍',
    description: '왼손 새끼(ㅁ, ㅂ)와 오른손 새끼(ㅔ) 중심으로 힘을 길러요.',
    pool: [
      '메', '모', '머', '베', '보', '버',
      '멤', '몸', '멈', '봄', '범', '법',
    ],
  }),
  createPillarStage({
    id: '4-11',
    shortLabel: '새끼2',
    title: '4-11 · [새끼 집중] 왼손 새끼 3줄 왕복',
    description: '왼손 새끼손가락으로 ㅂ, ㅁ, ㅋ 구역을 정확히 구분해요.',
    pool: [
      '모', '머', '보', '버', '코', '커',
      '몸', '멈', '봄', '범', '법', '콤', '컴', '컵',
    ],
  }),
  createPillarStage({
    id: '4-12',
    shortLabel: '새끼3',
    title: '4-12 · [새끼 집중] 위아래 모두 연습',
    description: '새끼손가락 세로 기둥(ㅋ 포함)과 받침을 완성해요.',
    pool: [
      '메', '베', '케', '모', '보', '코', '머', '버', '커',
      '몸', '봄', '범', '법', '콤', '컴', '컵',
    ],
  }),

  // Phase 3: 통합 & 실전 낱말 전이
  createStage({
    id: '5',
    shortLabel: '5단계',
    title: '5단계 · 겹모음 & 여러 받침',
    description: '배운 자음·모음을 모두 모아 겹모음(외, 왜, 워)과 받침을 쳐요.',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      intro: STAGE5_INTRO,
      practice: STAGE5_PRACTICE,
      review: [...STAGE5_INTRO, ...STAGE5_PRACTICE],
    },
  }),
  createStage({
    id: '6',
    shortLabel: '6단계',
    title: '6단계 · 쌍자음(시프트) & 낱말',
    description: '시프트(⇧) 쌍자음과 두세 글자 낱말로 실전 타자를 완성해요.',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      intro: [
        '까', '꼬', '꾸', '따', '또', '뚜', '빠', '뽀', '뿌',
        '싸', '쏘', '쓰', '짜', '쪼', '쭈',
        '땀', '빵', '싹', '꿈', '꿀', '꽃', '예', '얘',
      ],
      practice: [
        '나무', '바다', '구름', '토끼', '사과', '학교',
        '가방', '연필', '하늘', '바람', '별빛', '꽃잎',
      ],
      review: [
        '도토리', '다람쥐', '무지개', '코끼리', '기린',
        '강아지', '고양이', '자동차', '비행기', '선생님',
      ],
    },
  }),
];

export function getStageById(stageId: string): StageDefinition {
  return (
    CURRICULUM_STAGES.find((stage) => stage.id === stageId) ??
    CURRICULUM_STAGES[0]
  );
}

export function getNextStage(stageId: string): StageDefinition | undefined {
  const idx = CURRICULUM_STAGES.findIndex((stage) => stage.id === stageId);
  if (idx < 0 || idx + 1 >= CURRICULUM_STAGES.length) return undefined;
  return CURRICULUM_STAGES[idx + 1];
}

export interface MasteryEvaluation {
  passed: boolean;
  stars: 1 | 2 | 3;
  headline: string;
  message: string;
}

export function evaluateMasteryGate(
  accuracy: number,
  hasNextStage: boolean = true,
): MasteryEvaluation {
  if (accuracy >= MASTERY_ACCURACY_THRESHOLD) {
    const isThreeStars = accuracy >= 90;

    if (!hasNextStage) {
      if (isThreeStars) {
        return {
          passed: true,
          stars: 3,
          headline: '🎉 축하해요! 타자 마스터 탄생!',
          message: `정확도 ${accuracy}%로 모든 과정을 완벽하게 끝마쳤어요!`,
        };
      }
      return {
        passed: true,
        stars: 2,
        headline: '대단해요! 모든 단계를 마쳤어요!',
        message: `정확도 ${accuracy}%로 멋지게 해냈어요! 별 3개(90% 이상)에도 도전해 볼까요?`,
      };
    }

    if (isThreeStars) {
      return {
        passed: true,
        stars: 3,
        headline: accuracy === 100 ? '100점 만점! 완벽해요!' : '정말 완벽해요! 최고예요!',
        message: `정확도 ${accuracy}%로 별 3개를 모두 모았어요!`,
      };
    }

    return {
      passed: true,
      stars: 2,
      headline: '잘했어요! 다음 단계 통과!',
      message: `정확도 ${accuracy}%로 통과했어요! 별 3개(90% 이상)에도 도전해 볼까요?`,
    };
  }

  return {
    passed: false,
    stars: 1,
    headline: '아쉬워요! 한 번 더 해볼까요?',
    message: `정확도 ${accuracy}%예요. 80%를 넘기면 다음 단계로 갈 수 있어요!`,
  };
}

import {
  type CorrectionMode,
  type StageSetsConfig,
} from '../engine/TypingEngine';
import { decomposeText } from '../utils/hangul';
import { getKeyLookupByJamo } from './keyboardLayout';

export const MASTERY_ACCURACY_THRESHOLD = 80;

export type StageKind = 'foundation' | 'finger_pillar' | 'integration';
export type StageGroup = 'basic' | 'intermediate' | 'advanced' | 'practical';

export const STAGE_GROUP_META: ReadonlyArray<{
  id: StageGroup;
  label: string;
}> = [
  { id: 'basic', label: '기초' },
  { id: 'intermediate', label: '중급' },
  { id: 'advanced', label: '고급' },
  { id: 'practical', label: '실전' },
];

export interface StageDefinition {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  group: StageGroup;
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
  group: StageGroup;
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
    group: config.group,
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

export const CURRICULUM_STAGES: readonly StageDefinition[] = [
  // ============================================================================
  // 기초 그룹 (1~6단계)
  // ============================================================================
  createStage({
    id: '1',
    shortLabel: '1',
    title: '1단계 · 가운데 줄 첫걸음 (ㄹ, ㅎ, ㅓ, ㅗ)',
    description: '왼손 검지(ㄹ, ㅎ)와 오른손 검지(ㅗ, ㅓ)로 첫 글자를 쳐봐요.',
    group: 'basic',
    kind: 'foundation',
    correctionMode: 'guard',
    sets: {
      intro: ['로', '러', '호', '허'],
      practice: ['롤', '럴', '홀', '헐'],
      review: ['로', '러', '호', '허', '롤', '럴', '홀', '헐'],
    },
  }),
  createStage({
    id: '2',
    shortLabel: '2',
    title: '2단계 · 자주 쓰는 ㅇ과 ㅏ (ㄹ, ㅎ, ㅇ, ㅏ)',
    description: '가장 자주 나오는 ㅇ과 ㅏ를 더해 재미있는 글자를 만들어요.',
    group: 'basic',
    kind: 'foundation',
    correctionMode: 'guard',
    sets: {
      intro: ['라', '러', '하', '허', '아', '어'],
      practice: ['랄', '럴', '할', '헐', '알', '얼', '랑', '렁', '항', '헝'],
      review: ['라', '하', '아', '랄', '할', '알', '랑', '항'],
    },
  }),
  createStage({
    id: '3',
    shortLabel: '3',
    title: '3단계 · 왼손 검지 위로 쭉! (ㄱ, ㅅ, ㅣ)',
    description: '왼손 검지를 윗줄(ㄱ, ㅅ)로 올리고 오른손 약지(ㅣ)를 이어 쳐요.',
    group: 'basic',
    kind: 'foundation',
    correctionMode: 'backspace',
    sets: {
      intro: ['기', '리', '시', '히'],
      practice: ['길', '실', '힐', '릭', '식', '힉', '깃', '릿', '싯'],
      review: ['기', '리', '시', '히', '길', '실', '힐', '식'],
    },
  }),
  createStage({
    id: '4',
    shortLabel: '4',
    title: '4단계 · 오른손 검지 위아래로! (ㄴ, ㅜ, ㅡ, ㅕ, ㅛ)',
    description: '왼손 약지(ㄴ)와 오른손 검지 위·아랫줄(ㅕ, ㅛ, ㅜ, ㅡ)을 익혀요.',
    group: 'basic',
    kind: 'foundation',
    correctionMode: 'backspace',
    sets: {
      intro: ['너', '노', '누', '느', '녀', '뇨'],
      practice: ['넌', '논', '눈', '는', '년', '뇬'],
      review: ['너', '노', '누', '느', '넌', '눈', '년', '뇨'],
    },
  }),
  createStage({
    id: '5',
    shortLabel: '5',
    title: '5단계 · 왼손 새끼손가락 힘! (ㅁ, ㅂ)',
    description: '왼손 새끼손가락(ㅁ, ㅂ)으로 가운데 줄과 윗줄을 오가요.',
    group: 'basic',
    kind: 'foundation',
    correctionMode: 'backspace',
    sets: {
      intro: ['마', '머', '모', '바', '버', '보'],
      practice: ['맘', '멈', '몸', '밤', '범', '봄', '밥', '법'],
      review: ['마', '모', '바', '보', '맘', '몸', '밤', '봄'],
    },
  }),
  createStage({
    id: '6',
    shortLabel: '6',
    title: '6단계 · 낱말 놀이 1 (배운 14글자 모음)',
    description: '지금까지 배운 14개 글자로 쉬운 2~3글자 낱말을 차근차근 쳐봐요.',
    group: 'basic',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'word',
      itemsPerSet: 2,
      totalSets: 5,
      intro: ['우리', '미소', '소리', '나라', '아기', '오리', '나비', '나무'],
      practice: ['하늘', '구름', '바람', '사랑', '사람', '가방', '비누'],
      review: ['어머니', '고구마', '바나나', '호랑이', '물고기', '소나무', '미나리'],
    },
  }),

  // ============================================================================
  // 중급 그룹 (7~12단계)
  // ============================================================================
  createStage({
    id: '7',
    shortLabel: '7',
    title: '7단계 · 왼손 검지 아래로 쏙! (ㅍ, ㅠ)',
    description: '가운데 줄(ㄹ, ㅎ)을 지나 아랫줄(ㅍ, ㅠ)까지 부드럽게 내려가요.',
    group: 'intermediate',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['피', '퓨', '리', '류', '히', '휴'],
      practice: ['필', '릴', '힐', '핍', '립', '힙', '품', '풀'],
      review: ['피', '퓨', '리', '휴', '필', '품', '풀', '힙'],
    },
  }),
  createStage({
    id: '8',
    shortLabel: '8',
    title: '8단계 · 가운뎃손가락 위아래! (ㄷ, ㅊ, ㅑ)',
    description: '양손 가운뎃손가락으로 위·가운데·아랫줄(ㄷ, ㅇ, ㅊ, ㅏ, ㅑ)을 쳐요.',
    group: 'intermediate',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['다', '댜', '아', '야', '차', '챠'],
      practice: ['당', '앙', '양', '창', '닫', '다'],
      review: ['다', '아', '차', '야', '당', '양', '창', '닫'],
    },
  }),
  createStage({
    id: '9',
    shortLabel: '9',
    title: '9단계 · ㅋ과 윗줄 모음 연결! (ㅋ, ㅕ, ㅛ)',
    description: '왼손 아랫줄 ㅋ과 오른손 검지 윗줄(ㅕ, ㅛ)을 이어 쳐요.',
    group: 'intermediate',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['뎌', '됴', '벼', '뵤', '쳐', '쵸', '켜', '쿄'],
      practice: ['여', '요', '병', '영', '청', '명', '법', '컴', '덤', '첨'],
      review: ['벼', '뵤', '쳐', '켜', '여', '병', '영', '컴'],
    },
  }),
  createStage({
    id: '10',
    shortLabel: '10',
    title: '10단계 · 약지손가락 위아래! (ㅈ, ㅌ, ㅐ, ㅣ)',
    description: '양손 약지로 위·가운데·아랫줄(ㅈ, ㄴ, ㅌ, ㅐ, ㅣ)을 정확히 짚어요.',
    group: 'intermediate',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['내', '재', '태', '니', '지', '티'],
      practice: ['낸', '잰', '탠', '닌', '진', '틴'],
      review: ['내', '재', '태', '니', '지', '티', '잰', '진'],
    },
  }),
  createStage({
    id: '11',
    shortLabel: '11',
    title: '11단계 · 오른손 새끼손가락 ㅔ! (ㅂ, ㅈ, ㅋ, ㅌ, ㅣ, ㅔ)',
    description: '기본 자리 ㅣ를 거쳐 오른손 새끼손가락(ㅔ) 위치를 또렷이 익혀요.',
    group: 'intermediate',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['비', '베', '지', '제', '키', '케', '티', '테'],
      practice: ['벤', '젠', '켄', '텐', '빈', '진', '킨', '틴', '빚', '빕'],
      review: ['베', '제', '케', '테', '비', '지', '벤', '진'],
    },
  }),
  createStage({
    id: '12',
    shortLabel: '12',
    title: '12단계 · 낱말 놀이 2 (기본 자모 & 기초 겹모음)',
    description: '기본 자음 14개와 모음 12개로 낱말을 치고 기초 겹모음(ㅘ·ㅟ·ㅝ·ㅢ)을 익혀요.',
    group: 'intermediate',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'word',
      itemsPerSet: 2,
      totalSets: 5,
      intro: ['네모', '세모', '그네', '숙제', '케이크', '테이프', '레몬'],
      practice: ['학교', '연필', '요리', '겨울', '여름', '여행', '우유'],
      review: ['사과', '가위', '바위', '화분', '과일', '병원', '의자', '태권도', '지우개'],
    },
  }),

  // ============================================================================
  // 고급 그룹 (13~16단계)
  // ============================================================================
  createStage({
    id: '13',
    shortLabel: '13',
    title: '13단계 · 오른손 시프트 쌍자음 1 (ㄲ, ㅆ)',
    description: '오른손 새끼로 시프트를 누른 채 왼손 검지(ㄲ, ㅆ)를 쳐요.',
    group: 'advanced',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['꺼', '꼬', '꾸', '끄', '써', '쏘', '쑤', '쓰'],
      practice: ['꼭', '꾹', '쏙', '쑥', '꼴', '쏠', '쓸', '끌'],
      review: ['꼬', '꾸', '쏘', '쑤', '꼭', '꾹', '쏙', '쑥'],
    },
  }),
  createStage({
    id: '14',
    shortLabel: '14',
    title: '14단계 · 오른손 시프트 쌍자음 2 (ㄸ, ㅉ, ㅃ)',
    description: '오른손 시프트와 왼손 손가락(ㄸ, ㅉ, ㅃ) 조합을 완성해요.',
    group: 'advanced',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['떠', '또', '쩌', '쪼', '뻐', '뽀'],
      practice: ['뚜', '뜨', '쭈', '쯔', '뿌', '쁘'],
      review: ['떤', '쫀', '뻔', '쩜', '뿜', '뜬'],
    },
  }),
  createStage({
    id: '15',
    shortLabel: '15',
    title: '15단계 · 왼손 시프트 겹모음 (ㅒ, ㅖ)',
    description: '왼손 새끼로 시프트를 누르고 오른손 약지·새끼(ㅒ, ㅖ)를 쳐요.',
    group: 'advanced',
    kind: 'finger_pillar',
    correctionMode: 'backspace',
    sets: {
      intro: ['얘', '예', '애', '에', '이', '데'],
      practice: ['얭', '옝', '앵', '엥', '댕', '뎅'],
      review: ['얘', '예', '얭', '옝', '애', '에'],
    },
  }),
  createStage({
    id: '16',
    shortLabel: '16',
    title: '16단계 · 낱말 놀이 3 (쌍자음 + 입문 겹받침)',
    description: '양쪽 시프트 쌍자음과 ㅒ·ㅖ를 낱말 속에서 치고 쉬운 겹받침도 맛봐요.',
    group: 'advanced',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'word',
      itemsPerSet: 2,
      totalSets: 5,
      intro: ['토끼', '딸기', '빵집', '코끼리', '까치', '씨앗', '쪽지'],
      practice: ['시계', '얘기', '차례', '세계', '계산', '계절', '예절'],
      review: ['짜장면', '돼지', '많다', '회사', '넓다', '쓰레기', '아저씨'],
    },
  }),

  // ============================================================================
  // 실전 그룹 (17~20단계)
  // ============================================================================
  createStage({
    id: '17',
    shortLabel: '17',
    title: '17단계 · 낱말 놀이 4 (심화 겹모음 & 겹받침 완성)',
    description: 'ㅞ·ㅙ 겹모음과 ㄺ·ㄻ·ㄼ·ㅄ·ㄵ 겹받침 낱말을 차근차근 완성해요.',
    group: 'practical',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'word',
      itemsPerSet: 2,
      totalSets: 5,
      intro: ['외투', '스웨터', '궤도', '가위', '과자', '의사'],
      practice: ['맑다', '읽다', '없다', '삶다', '밟다', '넓다'],
      review: ['괜찮다', '앉다', '짧다', '밝다', '싫다', '많다'],
    },
  }),
  createStage({
    id: '18',
    shortLabel: '18',
    title: '18단계 · 띄어쓰기와 쉼표·마침표 (Space, , .)',
    description: '오른손 엄지로 스페이스 바를 누르고, 쉼표(,)와 마침표(.)로 문장 호흡을 익혀요.',
    group: 'practical',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'item',
      intro: ['파란 하늘', '작은 별빛', '맑은 시냇물'],
      practice: ['사과, 배.', '봄, 여름.', '토끼가 뛴다.'],
      review: ['파란 하늘, 맑은 바람.', '비가 온다, 꽃이 핀다.', '따뜻한 햇살, 시원한 바람.'],
    },
  }),
  createStage({
    id: '19',
    shortLabel: '19',
    title: '19단계 · 시프트 문장부호 (? ! " \' :)',
    description: '반대편 시프트를 누른 채 물음표·느낌표·따옴표·쌍점을 리듬감 있게 붙여요.',
    group: 'practical',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'item',
      intro: ['어디 가니?', '정말 멋지다!', '누구니?'],
      practice: ['"안녕!"', "'뭐 할까?'", '"고마워!"'],
      review: ['시간: 9시!', '다람쥐: "안녕!"', "'아싸, 찾았다!'"],
    },
  }),
  createStage({
    id: '20',
    shortLabel: '20',
    title: '20단계 · 짧은 문장 완성 (타자 마스터!)',
    description: '배운 모든 글자와 띄어쓰기·문장부호로 재미있는 짧은 문장을 완성해요.',
    group: 'practical',
    kind: 'integration',
    correctionMode: 'backspace',
    sets: {
      setMode: 'item',
      intro: [
        '다람쥐가 도토리를 줍는다.',
        '고양이가 햇볕을 쬔다.',
      ],
      practice: [
        '오늘 날씨가 정말 맑구나!',
        '우리 함께 학교에 갈까?',
      ],
      review: [
        '아침에 일어나면, 창문을 활짝 열어요.',
        '비가 그치고, 무지개가 떴어요!',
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
    message: '정확도 80%를 넘기면 다음 단계와 도토리가 열려요!',
  };
}

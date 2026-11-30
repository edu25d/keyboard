import { type CorrectionMode } from '../engine/TypingEngine';
import { decomposeText } from '../utils/hangul';
import { getKeyLookupByJamo } from './keyboardLayout';

export const MASTERY_ACCURACY_THRESHOLD = 95;

export interface StageDefinition {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  correctionMode: CorrectionMode;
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

export const CURRICULUM_STAGES: readonly StageDefinition[] = [
  {
    id: '1-A',
    shortLabel: '1-A',
    title: 'Stage 1-A · 검지 집중 (기본)',
    description: '왼손 검지(ㄹ, ㅎ)와 오른손 검지(ㅗ, ㅓ)로 2타 글자를 만들어요.',
    correctionMode: 'guard',
    syllablePool: ['로', '러', '호', '허'],
    allowedKeyCodes: deriveAllowedKeyCodes(['로', '러', '호', '허'], 'guard'),
  },
  {
    id: '1-B',
    shortLabel: '1-B',
    title: 'Stage 1-B · 검지 집중 (받침)',
    description: '검지 핑퐁으로 받침 있는 3타 글자를 조립해요.',
    correctionMode: 'guard',
    syllablePool: ['롤', '헐', '홀', '럴'],
    allowedKeyCodes: deriveAllowedKeyCodes(['롤', '헐', '홀', '럴'], 'guard'),
  },
  {
    id: '2-A',
    shortLabel: '2-A',
    title: 'Stage 2-A · 약지/중지 결합',
    description: '왼손 약지(ㄴ)와 오른손 중지(ㅏ)를 함께 사용해요.',
    correctionMode: 'guard',
    syllablePool: ['나', '노', '너', '라', '하'],
    allowedKeyCodes: deriveAllowedKeyCodes(
      ['나', '노', '너', '라', '하'],
      'guard',
    ),
  },
  {
    id: '2-B',
    shortLabel: '2-B',
    title: 'Stage 2-B · 약지/중지 (받침)',
    description: '배운 손가락으로 받침(ㄴ, ㄹ) 글자를 완성해요.',
    correctionMode: 'guard',
    syllablePool: ['날', '널', '논', '난', '할', '한'],
    allowedKeyCodes: deriveAllowedKeyCodes(
      ['날', '널', '논', '난', '할', '한'],
      'guard',
    ),
  },
  {
    id: '3',
    shortLabel: '3',
    title: 'Stage 3 · 홈 자리 완성 & 지우개 해금',
    description: '홈 자리 10키를 모두 쓰고, 지우개(Backspace) 키를 배워요.',
    correctionMode: 'backspace',
    syllablePool: ['미', '니', '오', '리', '호', '어', '아', '이'],
    allowedKeyCodes: deriveAllowedKeyCodes(
      ['미', '니', '오', '리', '호', '어', '아', '이'],
      'backspace',
      ['Semicolon'],
    ),
    backspaceOnboarding:
      '오른손 새끼손가락으로 지우개 키(Backspace)를 눌러 오타를 직접 고쳐보세요!',
  },
  {
    id: '4',
    shortLabel: '4',
    title: 'Stage 4 · 윗줄 및 복합모음',
    description: '검지 윗줄(ㄱ, ㅅ, ㅛ, ㅕ)과 복합모음(외, 왜, 워)을 익혀요.',
    correctionMode: 'backspace',
    syllablePool: ['고', '서', '거', '효', '겨', '려', '외', '왜', '워'],
    allowedKeyCodes: deriveAllowedKeyCodes(
      ['고', '서', '거', '효', '겨', '려', '외', '왜', '워'],
      'backspace',
    ),
  },
  {
    id: '5',
    shortLabel: '5',
    title: 'Stage 5 · 복합모음 받침 & 단어 전이',
    description: '복합모음 받침과 2음절 단어로 실전 타자를 완성해요.',
    correctionMode: 'backspace',
    syllablePool: ['왕', '원', '광', '달', '별', '봄', '곰', '나무'],
    allowedKeyCodes: deriveAllowedKeyCodes(
      ['왕', '원', '광', '달', '별', '봄', '곰', '나무'],
      'backspace',
    ),
  },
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

export function evaluateMasteryGate(accuracy: number): MasteryEvaluation {
  if (accuracy >= MASTERY_ACCURACY_THRESHOLD) {
    const stars: 2 | 3 = accuracy >= 98 ? 3 : 2;
    return {
      passed: true,
      stars,
      headline: '참 잘했어요! 다음 단계가 열렸어요!',
      message: `정확도 ${accuracy}%로 숙련 기준(${MASTERY_ACCURACY_THRESHOLD}%)을 통과했어요.`,
    };
  }

  return {
    passed: false,
    stars: 1,
    headline: '조금만 더 연습해 볼까요?',
    message: `정확도 ${accuracy}%예요. ${MASTERY_ACCURACY_THRESHOLD}% 이상 달성하면 다음 단계로 넘어갈 수 있어요!`,
  };
}

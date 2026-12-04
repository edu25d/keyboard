export type EventPhase =
  | 'celebrate'
  | 'harvesting'
  | 'preview'
  | 'spinning'
  | 'dashboard'
  | 'closing_collapse'
  | 'closing_suck';

export const RANK_TITLES = [
  '도전자 다람쥐',
  '꼬마 타자 루키',
  '황금 손가락',
  '타자 챔피언',
  '키보드 달인',
  '전설의 타자 왕',
] as const;

export const CROWN_PRAISES = [
  '온 키보드를 끝까지 돌았어요! 첫 왕관에 도전해요!',
  '대단해요! 첫 번째 왕관을 멋지게 차지했어요!',
  '벌써 두 번째 왕관! 손가락이 키보드 위를 날아다녀요!',
  '왕관 3개 달성! 우리 반 최고의 타자 챔피언이에요!',
  '왕관 4개! 눈 감고도 척척 치는 타자 달인이에요!',
  '전설의 타자 왕! 다람쥐 친구들이 모두 박수를 쳐요!',
] as const;

export const SHELF_GROUPS = [
  {
    id: 'basic',
    label: '기초 자음\n1~6단계',
    tagClass: 'bg-sky-100 text-sky-700',
  },
  {
    id: 'intermediate',
    label: '기초 모음\n7~12단계',
    tagClass: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'advanced',
    label: '쌍자음\n13~16단계',
    tagClass: 'bg-rose-100 text-rose-700',
  },
  {
    id: 'practical',
    label: '실전 문장\n17~20단계',
    tagClass: 'bg-emerald-100 text-emerald-700',
  },
] as const;

export interface StageShelfItem {
  id: string;
  shortLabel: string;
  group: string;
  acc: number;
  isUnlocked: boolean;
  isThreeStars: boolean;
}

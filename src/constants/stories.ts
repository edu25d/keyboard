import acorn1 from '../assets/stories/acorn_1.jpg';
import acorn2 from '../assets/stories/acorn_2.jpg';
import acorn3 from '../assets/stories/acorn_3.jpg';
import airplane1 from '../assets/stories/airplane_1.jpg';
import airplane2 from '../assets/stories/airplane_2.jpg';
import airplane3 from '../assets/stories/airplane_3.jpg';
import map1 from '../assets/stories/map_1.jpg';
import map2 from '../assets/stories/map_2.jpg';
import map3 from '../assets/stories/map_3.jpg';
import treasure1 from '../assets/stories/treasure_1.jpg';
import treasure2 from '../assets/stories/treasure_2.jpg';
import treasure3 from '../assets/stories/treasure_3.jpg';

export interface StoryPanel {
  image: string;
  caption: string;
}

export interface StageStory {
  id: string;
  title: string;
  /** [0]: 첫 장면(관심 유도), [1]: 1세트 완료, [2]: 2세트 완료, [3]: 최종 완료 */
  panels: readonly [StoryPanel, StoryPanel, StoryPanel, StoryPanel];
  /** 5세트 스테이지(단어 연습) 중간 브레이크 전용: 1단계×2, 2단계×2 (최종 완료는 panels[3] 3단계×1) */
  fiveSetBreaks: readonly [StoryPanel, StoryPanel, StoryPanel, StoryPanel];
}

export const STORIES: readonly StageStory[] = [
  {
    id: 'acorn',
    title: '도토리 씨앗 심기',
    panels: [
      {
        image: acorn1,
        caption: '다람쥐가 도토리 씨앗을 찾았대! 무슨 일이 일어날까?',
      },
      {
        image: acorn1,
        caption: '도토리 씨앗을 심었어! 이제 한 글자씩 키워보자.',
      },
      {
        image: acorn2,
        caption: '조금씩 자라나는 중이야. 물은 연습으로 주는 거야!',
      },
      {
        image: acorn3,
        caption: '드디어 싹! 오늘도 끝까지 해낸 너 정말 대단해.',
      },
    ],
    fiveSetBreaks: [
      {
        image: acorn1,
        caption: '도토리 씨앗을 심었어! 이제 한 글자씩 물을 줄 준비!',
      },
      {
        image: acorn1,
        caption: '땅속에서 씨앗이 꿈틀거리고 있어! 조금만 더 힘내자!',
      },
      {
        image: acorn2,
        caption: '와, 파란 싹이 고개를 내밀었어! 계속 잘하고 있어!',
      },
      {
        image: acorn2,
        caption: '줄기가 쑥쑥 자라고 있어! 마지막 세트만 남았어!',
      },
    ],
  },
  {
    id: 'map',
    title: '길을 찾는 지도',
    panels: [
      {
        image: map1,
        caption: '다람쥐 손에 지도가 들려 있어! 어디로 가는 걸까?',
      },
      {
        image: map1,
        caption: '지도에 작은 길이 보여! 이제 본격적으로 출발해 볼까?',
      },
      {
        image: map2,
        caption: '표시한 칸을 따라가고 있어. 거의 다 왔어!',
      },
      {
        image: map3,
        caption: '도착! 네 손가락이 지도를 제대로 읽었어.',
      },
    ],
    fiveSetBreaks: [
      {
        image: map1,
        caption: '지도에 작은 길이 보여! 이제 본격적으로 출발해 볼까?',
      },
      {
        image: map1,
        caption: '첫 번째 이정표를 지났어! 손가락이 길을 잘 찾고 있어!',
      },
      {
        image: map2,
        caption: '표시한 칸을 따라 숲길을 건너고 있어. 절반 넘게 왔어!',
      },
      {
        image: map2,
        caption: '저기 목적지가 보이기 시작해! 마지막 한 구간만 더!',
      },
    ],
  },
  {
    id: 'treasure',
    title: '보물 상자 잠금 해제',
    panels: [
      {
        image: treasure1,
        caption: '반짝이는 보물 상자가 잠겨 있어… 과연 열 수 있을까?',
      },
      {
        image: treasure1,
        caption: '자물쇠가 조금씩 움직여! 열쇠 조각을 모아보자.',
      },
      {
        image: treasure2,
        caption: '열쇠 조각이 모이고 있어. 조금만 더!',
      },
      {
        image: treasure3,
        caption: '찰칵! 상자가 열렸어! 너의 연습이 열쇠였어.',
      },
    ],
    fiveSetBreaks: [
      {
        image: treasure1,
        caption: '자물쇠가 조금씩 움직여! 첫 번째 열쇠 조각을 찾았어.',
      },
      {
        image: treasure1,
        caption: '반짝이는 열쇠 조각이 하나 더! 점점 가까워지고 있어.',
      },
      {
        image: treasure2,
        caption: '열쇠 조각들이 맞춰지고 있어! 조금만 더 집중해 보자!',
      },
      {
        image: treasure2,
        caption: '자물쇠가 곧 열릴 것 같아! 마지막 세트만 남았어!',
      },
    ],
  },
  {
    id: 'letter',
    title: '친구에게 편지 쓰기',
    panels: [
      {
        image: map1,
        caption: '다람쥐가 예쁜 편지지를 꺼냈대! 누구에게 보낼까?',
      },
      {
        image: map1,
        caption: '친구에게 편지를 써볼까? 한 글자씩!',
      },
      {
        image: map2,
        caption: '정성스럽게 써 내려가고 있어. 끝까지 가자!',
      },
      {
        image: map3,
        caption: '편지 보내기 완료! 너의 마음이 전해졌어.',
      },
    ],
    fiveSetBreaks: [
      {
        image: map1,
        caption: '친구에게 편지를 써볼까? 첫 문장을 멋지게 시작했어!',
      },
      {
        image: map1,
        caption: '따뜻한 인사말이 채워지고 있어! 한 글자씩 또박또박!',
      },
      {
        image: map2,
        caption: '정성스럽게 내용을 적고 있어. 친구가 정말 좋아하겠다!',
      },
      {
        image: map2,
        caption: '이제 마지막 마무리 인사만 쓰면 돼! 끝까지 파이팅!',
      },
    ],
  },
  {
    id: 'airplane',
    title: '종이비행기 날리기',
    panels: [
      {
        image: airplane1,
        caption: '다람쥐가 종이비행기를 접었대! 얼마나 멀리 날아갈까?',
      },
      {
        image: airplane1,
        caption: '비행기 준비 완료! 출발선에 서자.',
      },
      {
        image: airplane2,
        caption: '가속 중! 더 또박또박 치면 더 빨라져!',
      },
      {
        image: airplane3,
        caption: '하늘로 날아올랐어! 드디어 성공!',
      },
    ],
    fiveSetBreaks: [
      {
        image: airplane1,
        caption: '비행기 준비 완료! 힘차게 첫 바람을 타기 시작했어!',
      },
      {
        image: airplane1,
        caption: '바람을 타고 날개가 흔들리지 않게 균형을 잡는 중이야!',
      },
      {
        image: airplane2,
        caption: '가속 중! 더 또박또박 치면 구름 위까지 날아갈 수 있어!',
      },
      {
        image: airplane2,
        caption: '최고 속도에 가까워졌어! 마지막 세트까지 힘내자!',
      },
    ],
  },
];

const STAGE_STORY_MAP: Record<string, string> = {
  '1': 'acorn',
  '2': 'airplane',
  '3': 'treasure',
  '4': 'map',
  '5': 'letter',
  '6': 'airplane',
  '7': 'acorn',
  '8': 'treasure',
  '9': 'map',
  '10': 'letter',
  '11': 'airplane',
  '12': 'acorn',
  '13': 'treasure',
  '14': 'map',
  '15': 'letter',
  '16': 'airplane',
  '17': 'acorn',
  '18': 'map',
  '19': 'letter',
  '20': 'treasure',
};

export function getStoryForStage(stageId: string): StageStory {
  const storyId = STAGE_STORY_MAP[stageId] ?? 'acorn';
  return STORIES.find((s) => s.id === storyId) ?? STORIES[0];
}

export function getStoryBreakPanel(
  story: StageStory,
  completedSet: number,
  totalSets: number,
): StoryPanel {
  if (totalSets === 5) {
    const idx = Math.min(
      Math.max(completedSet - 1, 0),
      story.fiveSetBreaks.length - 1,
    );
    return story.fiveSetBreaks[idx];
  }
  const panelIndex = Math.min(completedSet, story.panels.length - 1);
  return story.panels[panelIndex] ?? story.panels[1];
}

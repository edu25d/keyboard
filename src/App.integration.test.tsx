// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { getStoryBreakPanel, getStoryForStage } from './constants/stories';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  HTMLElement.prototype.getBoundingClientRect = function () {
    return {
      width: 56,
      height: 48,
      top: 100,
      left: 100,
      right: 156,
      bottom: 148,
      x: 100,
      y: 100,
      toJSON: () => {},
    } as DOMRect;
  };
  if (typeof globalThis.localStorage?.clear !== 'function') {
    const store = new Map<string, string>();
    const storageMock: Storage = {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
    };
    Object.defineProperty(globalThis, 'localStorage', {
      value: storageMock,
      configurable: true,
    });
    Object.defineProperty(window, 'localStorage', {
      value: storageMock,
      configurable: true,
    });
  }
});

describe('App UI 통합 테스트', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    // 1~20단계 모두 해금된 상태로 초기화하여 스테이지 전환 테스트 지원
    localStorage.setItem(
      'komataja:progress:v1',
      JSON.stringify({
        schemaVersion: 2,
        activeProfileId: 'test-user',
        lastPlayedAt: new Date().toISOString(),
        profiles: [
          {
            id: 'test-user',
            name: '테스트',
            unlockedStageIds: Array.from({ length: 20 }, (_, i) => String(i + 1)),
            clearedStageIds: [],
            bestAccuracyByStage: {},
            acorns: 0,
            updatedAt: new Date().toISOString(),
          },
        ],
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('StatsBar 드롭다운이 열려 있으면 Space 키가 배경 스테이지로 전달되지 않는다', () => {
    render(<App />);
    const stage = screen.getByLabelText('꼬마 타자 연습 스테이지');

    // 드롭다운 열기
    const stageBtn = screen.getByRole('button', { name: '학습 단계 선택' });
    fireEvent.click(stageBtn);
    expect(stageBtn.getAttribute('aria-expanded')).toBe('true');

    // 드롭다운이 열린 상태에서 Space 입력 -> 홈 체크인이 유지되어야 함
    fireEvent.keyDown(stage, { code: 'Space', key: ' ' });
    expect(screen.getByText(/먼저 볼록한 점/)).toBeTruthy();

    // Escape로 드롭다운 닫기 후 Space 입력 -> 웨이브 시작
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(stageBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(stage, { code: 'Space', key: ' ' });
    expect(screen.queryByText(/먼저 볼록한 점/)).toBeNull();
  });

  it('6단계(단어)는 홈 체크인 Space 후 웨이브 없이 즉시 연습을 시작한다', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '학습 단계 선택' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /^6\s/ }));

    const stage = screen.getByLabelText('꼬마 타자 연습 스테이지');
    fireEvent.keyDown(stage, { code: 'Space', key: ' ' });

    // 홈 체크인 오버레이가 즉시 사라지고 단어 연습 화면 진입
    expect(screen.queryByText(/먼저 볼록한 점/)).toBeNull();
  });

  it('18단계는 쉼표(,) → 마침표(.) 시연 후 엄지(␣ 띄어쓰기) 대기 상태에서 Space로 시작한다', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '학습 단계 선택' }));
    fireEvent.click(screen.getByRole('tab', { name: /실전/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /^18\s/ }));

    const stage = screen.getByLabelText('꼬마 타자 연습 스테이지');
    fireEvent.keyDown(stage, { code: 'Space', key: ' ' });

    // step 0: ',' (850ms) -> gap (240ms) -> step 1: '.' (850ms) -> gap (240ms) -> awaitSpace
    for (const ms of [850, 240, 850, 240]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }

    expect(screen.getByText('엄지 ( ␣ 띄어쓰기 )')).toBeTruthy();

    // Space 입력 시 연습 진입
    fireEvent.keyDown(stage, { code: 'Space', key: ' ' });
    expect(screen.queryByText('엄지 ( ␣ 띄어쓰기 )')).toBeNull();
  });

  it('19단계는 2박 Right Shift 시연 중 ①과 ② 라벨을 동시에 표시한다', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '학습 단계 선택' }));
    fireEvent.click(screen.getByRole('tab', { name: /실전/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /^19\s/ }));

    const stage = screen.getByLabelText('꼬마 타자 연습 스테이지');
    fireEvent.keyDown(stage, { code: 'Space', key: ' ' });

    // step 0: '\'' (850 + 240) -> step 1: ShiftRight beat1 (850 + 240) -> step 2: ShiftRight + Digit1 beat2
    for (const ms of [850, 240, 850, 240]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }

    expect(screen.getByText('① 오른손 시프트 유지!')).toBeTruthy();
    expect(screen.getByText('② 왼손 새끼로 ! 누르기')).toBeTruthy();
  });

  it('5세트 스테이지 스토리는 1단계×2, 2단계×2 이미지를 중복 없는 멘트로 반환한다', () => {
    const story = getStoryForStage('6');
    const b1 = getStoryBreakPanel(story, 1, 5);
    const b2 = getStoryBreakPanel(story, 2, 5);
    const b3 = getStoryBreakPanel(story, 3, 5);
    const b4 = getStoryBreakPanel(story, 4, 5);

    expect(b1.image).toBe(story.panels[0].image);
    expect(b2.image).toBe(story.panels[0].image);
    expect(b3.image).toBe(story.panels[2].image);
    expect(b4.image).toBe(story.panels[2].image);
    expect(new Set([b1.caption, b2.caption, b3.caption, b4.caption]).size).toBe(4);
  });

  it('allows renaming, adding, and deleting profiles in ProfileModal without JSON buttons', () => {
    render(<App />);

    // 상단 프로필 버튼으로 프로필 모달 열기
    fireEvent.click(screen.getByRole('button', { name: /테스트/ }));
    expect(screen.getByRole('dialog', { name: '누가 연습하나요?' })).toBeTruthy();

    // JSON 버튼이 제거되었는지 확인
    expect(screen.queryByRole('button', { name: /JSON/ })).toBeNull();

    // 선택 모드에서는 수정/삭제 버튼이 숨겨져 있는지 확인
    expect(screen.queryByRole('button', { name: /수정/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /삭제/ })).toBeNull();

    // 관리 모드(연필 아이콘)로 전환 후 이름 수정
    fireEvent.click(screen.getByRole('button', { name: '이름 고치기 및 지우기' }));
    expect(screen.queryByRole('button', { name: /삭제/ })).toBeNull(); // 마지막 1개일 때는 삭제 미노출
    fireEvent.click(screen.getByRole('button', { name: '테스트 이름 수정' }));
    const editInput = screen.getByDisplayValue('테스트');
    fireEvent.change(editInput, { target: { value: '5번 민준' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.getAllByText(/5번 민준/).length).toBeGreaterThan(0);

    // 관리 모드 종료 후 새 학생 추가 시 즉시 활성화 및 모달 닫힘
    fireEvent.click(screen.getByRole('button', { name: '관리 완료' }));
    fireEvent.click(screen.getByRole('button', { name: /새로운 사용자 추가하기/ }));
    const addInput = screen.getByPlaceholderText(/이름 또는 별명을 입력하세요/);
    fireEvent.change(addInput, { target: { value: '지민' } });
    fireEvent.click(screen.getByRole('button', { name: '추가하고 시작' }));
    expect(screen.queryByRole('dialog', { name: '누가 연습하나요?' })).toBeNull();

    // 다시 모달 열어 관리 모드에서 삭제
    fireEvent.click(screen.getByRole('button', { name: /지민/ }));
    fireEvent.click(screen.getByRole('button', { name: '이름 고치기 및 지우기' }));
    fireEvent.click(screen.getByRole('button', { name: '지민 삭제' }));
    fireEvent.click(screen.getByRole('button', { name: '지우기' }));
    expect(screen.queryByRole('button', { name: '지민 이름 수정' })).toBeNull();
  });

  it('connects teacher Google Sheet via ?sheet= param and shows header connection badge', () => {
    window.history.replaceState(
      null,
      '',
      '/?sheet=https%3A%2F%2Fscript.google.com%2Fmacros%2Fs%2Fdemo%2Fexec',
    );

    render(<App />);

    // 주소창에서 sheet 파라미터가 정리되었는지 확인
    expect(window.location.search).toBe('');

    // 상단 헤더에 연결 배지가 표시되는지 확인
    expect(screen.getByLabelText('선생님 시트 연결됨')).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyboardThemeModal } from './keyboard/KeyboardThemeModal';
import { Stage20CompletionModal } from './stage/Stage20CompletionModal';
import { StageBackdrop } from './stage/StageBackdrop';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }

  // jsdom canvas context mock for StageBackdrop / Stage20CompletionModal
  HTMLCanvasElement.prototype.getContext = vi.fn(() => {
    const grad = { addColorStop: vi.fn() };
    return {
      fillStyle: '',
      strokeStyle: '',
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      lineWidth: 1,
      lineCap: 'butt',
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      drawImage: vi.fn(),
      setTransform: vi.fn(),
      createRadialGradient: vi.fn(() => grad),
      createLinearGradient: vi.fn(() => grad),
    } as unknown as CanvasRenderingContext2D;
  }) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('KeyboardThemeModal (도토리 상점)', () => {
  afterEach(() => {
    cleanup();
  });

  it('해금된 테마는 즉시 적용하고, 잠긴 테마는 도토리 부족 시 구입이 차단된다', () => {
    const onSelectTheme = vi.fn();
    const onSelectFont = vi.fn();
    const onSelectStageTheme = vi.fn();
    const onClose = vi.fn();

    render(
      <KeyboardThemeModal
        isOpen
        selectedThemeId="macaron"
        selectedFontId="nanum"
        selectedStageThemeId="default"
        unlockedThemeIds={new Set(['macaron'])}
        unlockedFontIds={new Set(['nanum'])}
        unlockedStageThemeIds={new Set(['default'])}
        acornCount={0}
        onSelectTheme={onSelectTheme}
        onSelectFont={onSelectFont}
        onSelectStageTheme={onSelectStageTheme}
        onClose={onClose}
      />,
    );

    // 해금된 소프트 마카롱 테마 클릭 시 즉시 적용
    fireEvent.click(screen.getByText('소프트 마카롱'));
    expect(onSelectTheme).toHaveBeenCalledWith('macaron');

    // 잠긴 도토리 숲 원목 테마 클릭 시 구입 확인 UI 표시 (도토리 부족으로 버튼 비활성화)
    fireEvent.click(screen.getByText('도토리 숲 원목'));
    expect(screen.getByText(/부족/)).toBeTruthy();
    const buyBtn = screen.getByRole('button', { name: /구입하기/ });
    expect((buyBtn as HTMLButtonElement).disabled).toBe(true);

    // Escape 키로 모달 닫기
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('보유 도토리가 충분하면 무대 배경 탭에서 잠긴 테마를 구입·적용할 수 있다', () => {
    const onSelectStageTheme = vi.fn();

    render(
      <KeyboardThemeModal
        isOpen
        selectedThemeId="macaron"
        selectedFontId="nanum"
        selectedStageThemeId="default"
        unlockedThemeIds={new Set(['macaron'])}
        unlockedFontIds={new Set(['nanum'])}
        unlockedStageThemeIds={new Set(['default'])}
        acornCount={50}
        onSelectTheme={vi.fn()}
        onSelectFont={vi.fn()}
        onSelectStageTheme={onSelectStageTheme}
        onClose={vi.fn()}
      />,
    );

    // 배경 탭으로 전환
    fireEvent.click(screen.getByRole('button', { name: /🎨 배경/ }));
    fireEvent.click(screen.getByText('코지 서재'));

    const buyBtn = screen.getByRole('button', { name: /구입하기/ });
    expect((buyBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(buyBtn);

    expect(onSelectStageTheme).toHaveBeenCalledWith('cozy');
    expect(screen.getByText(/구입하고 적용했어요/)).toBeTruthy();
  });
});

describe('StageBackdrop (무대 배경 테마)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('코지 서재 테마에서 음절 완료 시 응원 콜아웃을 표시한다', () => {
    const { rerender } = render(
      <StageBackdrop stageThemeId="cozy" strokeKey={0} completeKey={0} />,
    );

    rerender(
      <StageBackdrop stageThemeId="cozy" strokeKey={1} completeKey={1} />,
    );

    expect(screen.getByText(/^(좋아!|잘했어!|그렇지!)$/)).toBeTruthy();
  });

  it('네온 워프(cyber) 및 클럽 비트(lofi) 캔버스 배경을 오류 없이 렌더링한다', () => {
    const { rerender } = render(
      <StageBackdrop stageThemeId="cyber" strokeKey={1} completeKey={0} />,
    );
    expect(document.querySelector('canvas')).toBeTruthy();

    rerender(
      <StageBackdrop stageThemeId="lofi" strokeKey={2} completeKey={1} />,
    );
    expect(document.querySelector('canvas')).toBeTruthy();
  });
});

describe('Stage20CompletionModal (20단계 완주 도감 & 왕관)', () => {
  const allUnlockedIds = Array.from({ length: 20 }, (_, i) => String(i + 1));
  const allUnlocked = new Set(allUnlockedIds);

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('Step 1 축하 화면에서 정확도·연속 타수를 표시한다', () => {
    render(
      <Stage20CompletionModal
        visible
        accuracy={94}
        streakMax={28}
        bestAccuracyByStage={{ '20': 94 }}
        unlockedStageIds={allUnlocked}
        crowns={0}
        onSelectStage={vi.fn()}
        onStartRechallengeTrack={vi.fn()}
      />,
    );

    expect(screen.getByText('온 키보드 1바퀴 완주!')).toBeTruthy();
    expect(screen.getAllByText('94%').length).toBeGreaterThan(0);
    expect(screen.getByText('28타')).toBeTruthy();
    expect(screen.getByRole('button', { name: /도감 열기/ })).toBeTruthy();
  });

  it('도감 모드에서 단계 카드를 뒤집어 연습하기를 누르면 해당 단계로 이동한다', () => {
    const onSelectStage = vi.fn();

    render(
      <Stage20CompletionModal
        visible
        initialDashboard
        accuracy={85}
        streakMax={12}
        bestAccuracyByStage={{ '1': 92, '2': 84 }}
        unlockedStageIds={allUnlocked}
        crowns={0}
        onSelectStage={onSelectStage}
        onStartRechallengeTrack={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('1~20단계 나의 타자 도감')).toBeTruthy();

    // 1단계 카드 클릭 후 뒷면 '연습하기' 버튼 클릭
    const stage1Labels = screen.getAllByText('1');
    fireEvent.click(stage1Labels[0]);
    const practiceButtons = screen.getAllByRole('button', {
      name: '연습하기',
    });
    fireEvent.click(practiceButtons[0]);

    expect(onSelectStage).toHaveBeenCalledWith('1');
  });

  it('전 단계 90% 이상 달성 시 왕관 받기 버튼을 통해 왕관을 제련한다', () => {
    const onClaimCrown = vi.fn();
    const allThreeStarsMap = Object.fromEntries(
      allUnlockedIds.map((id) => [id, 95]),
    );

    render(
      <Stage20CompletionModal
        visible
        initialDashboard
        accuracy={95}
        streakMax={30}
        bestAccuracyByStage={allThreeStarsMap}
        unlockedStageIds={allUnlocked}
        crowns={0}
        onSelectStage={vi.fn()}
        onStartRechallengeTrack={vi.fn()}
        onClaimCrown={onClaimCrown}
        onClose={vi.fn()}
      />,
    );

    const claimBtn = screen.getByRole('button', {
      name: /꼬마 타자 마스터 왕관 받기/,
    });
    fireEvent.click(claimBtn);

    // 왕관 제련 타이머 진행 (350 + 20*60 + 550 + 400ms 여유)
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(onClaimCrown).toHaveBeenCalledTimes(1);
    expect(screen.getByText('+1 왕관!')).toBeTruthy();
  });
});

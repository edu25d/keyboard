import { type MutableRefObject } from 'react';
import { SHELF_GROUPS, type StageShelfItem } from './stage20Constants';

export interface Stage20EncyclopediaShelfProps {
  isExpanded: boolean;
  isClosingCollapse: boolean;
  stageItems: StageShelfItem[];
  flippedStageId: string | null;
  onSetFlippedStageId: (
    updater: string | null | ((prev: string | null) => string | null),
  ) => void;
  claimState: 'idle' | 'forging' | 'claimed';
  harvestedStageIds: ReadonlySet<string>;
  stageTileRefs: MutableRefObject<Record<string, HTMLDivElement | null>>;
  onSelectStage: (stageId: string) => void;
  onClose?: () => void;
  onCloseWithAnimation: () => void;
  onPrimaryAction: () => void;
  nextRoundNumber: number;
  allThreeStars: boolean;
  twoStarStageIdsCount: number;
  hasUnplayedUnlocked: boolean;
}

export function Stage20EncyclopediaShelf({
  isExpanded,
  isClosingCollapse,
  stageItems,
  flippedStageId,
  onSetFlippedStageId,
  claimState,
  harvestedStageIds,
  stageTileRefs,
  onSelectStage,
  onClose,
  onCloseWithAnimation,
  onPrimaryAction,
  nextRoundNumber,
  allThreeStars,
  twoStarStageIdsCount,
  hasUnplayedUnlocked,
}: Stage20EncyclopediaShelfProps) {
  return (
    <div
      className={[
        'w-[790px] h-[568px] overflow-hidden z-[5] rounded-r-[30px]',
        isExpanded ? 'pointer-events-auto' : 'pointer-events-none',
      ].join(' ')}
    >
      <div
        style={{
          transitionDuration: isClosingCollapse ? '550ms' : '700ms',
        }}
        className={[
          'w-[790px] h-[568px] bg-gradient-to-b from-white to-slate-50 border-[3px] border-amber-400 border-l-0 rounded-r-[30px] px-6 py-4 flex flex-col justify-between gap-3 shadow-[20px_26px_65px_rgba(0,0,0,0.3)] transition-all ease-out',
          isExpanded
            ? 'translate-x-0 opacity-100'
            : '-translate-x-full opacity-0',
        ].join(' ')}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900">
              1~20단계 나의 타자 도감
            </h3>
            <p className="text-xs font-bold text-slate-500">
              카드를 누르면 뒤집히며 연습 버튼이 나와요
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11.5px] font-extrabold">
            <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700">
              ⭐⭐ 80~89%
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-200 text-amber-900">
              ⭐⭐⭐ 90%↑
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onCloseWithAnimation}
                aria-label="타자 도감 닫기"
                title="닫기 (Esc)"
                className="ml-1 w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-sm font-black cursor-pointer transition-colors"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div
          className="flex flex-col gap-2 justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSetFlippedStageId(null);
          }}
        >
          {SHELF_GROUPS.map((group) => {
            const groupItems = stageItems.filter(
              (item) => item.group === group.id,
            );
            return (
              <div
                key={group.id}
                className="flex items-center gap-3 bg-white border-2 border-slate-200 rounded-[18px] px-3 py-2 shadow-[0_3px_0_#e2e8f0]"
              >
                <span
                  className={[
                    'w-[92px] shrink-0 text-center py-2 px-1.5 rounded-xl text-xs font-black leading-tight whitespace-pre-line',
                    group.tagClass,
                  ].join(' ')}
                >
                  {group.label}
                </span>

                <div className="grid grid-cols-6 gap-2.5 flex-1">
                  {groupItems.map((item) => {
                    const isFlipped = flippedStageId === item.id;
                    const isHarvested =
                      claimState === 'claimed' ||
                      harvestedStageIds.has(item.id);
                    const effectiveAcc = isHarvested ? 0 : item.acc;
                    const effectiveThreeStars =
                      !isHarvested && item.isThreeStars;
                    const starsLabel = effectiveThreeStars
                      ? '⭐⭐⭐'
                      : effectiveAcc >= 80
                        ? '⭐⭐'
                        : effectiveAcc > 0
                          ? '⭐'
                          : '☆☆☆';
                    const accLabel =
                      effectiveAcc > 0 ? `${effectiveAcc}%` : null;
                    return (
                      <div
                        key={item.id}
                        ref={(el) => {
                          stageTileRefs.current[item.id] = el;
                        }}
                        className={[
                          'h-[68px] group',
                          item.isUnlocked && claimState !== 'forging'
                            ? 'cursor-pointer'
                            : 'opacity-50 cursor-default',
                        ].join(' ')}
                        style={{ perspective: '700px' }}
                        onClick={() => {
                          if (!item.isUnlocked || claimState === 'forging')
                            return;
                          onSetFlippedStageId((prev) =>
                            prev === item.id ? null : item.id,
                          );
                        }}
                      >
                        <div
                          className={[
                            'relative w-full h-full transition-transform duration-500',
                            item.isUnlocked && !isFlipped
                              ? 'group-hover:-translate-y-0.5'
                              : '',
                          ].join(' ')}
                          style={{
                            transformStyle: 'preserve-3d',
                            transform: isFlipped
                              ? 'rotateY(180deg)'
                              : 'rotateY(0deg)',
                            transitionTimingFunction:
                              'cubic-bezier(0.34, 1.35, 0.64, 1)',
                          }}
                        >
                          {/* 앞면 */}
                          <div
                            className={[
                              'absolute inset-0 rounded-[14px] flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors duration-300',
                              effectiveThreeStars
                                ? 'bg-gradient-to-b from-amber-50 to-amber-200 border-2 border-amber-500 shadow-[0_3px_0_#d97706]'
                                : effectiveAcc > 0
                                  ? 'bg-gradient-to-b from-slate-50 to-slate-200 border-2 border-slate-400 shadow-[0_3px_0_#64748b]'
                                  : 'bg-slate-50 border-2 border-slate-200 shadow-[0_2px_0_#e2e8f0]',
                            ].join(' ')}
                            style={{ backfaceVisibility: 'hidden' }}
                          >
                            <span
                              className={[
                                'text-sm font-black leading-none',
                                effectiveThreeStars
                                  ? 'text-amber-900'
                                  : effectiveAcc > 0
                                    ? 'text-slate-800'
                                    : 'text-slate-400',
                              ].join(' ')}
                            >
                              {item.shortLabel}
                            </span>
                            {!item.isUnlocked ? (
                              <svg
                                className="w-4 h-4 text-slate-300 mt-0.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-label="잠김"
                              >
                                <rect
                                  x="5"
                                  y="11"
                                  width="14"
                                  height="10"
                                  rx="2"
                                />
                                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                              </svg>
                            ) : (
                              <span
                                className={[
                                  'text-xs leading-none -tracking-widest',
                                  effectiveAcc === 0 ? 'text-slate-300' : '',
                                ].join(' ')}
                              >
                                {starsLabel}
                              </span>
                            )}
                            {accLabel && (
                              <span
                                className={[
                                  'text-[10.5px] font-extrabold tabular-nums',
                                  effectiveThreeStars
                                    ? 'text-amber-700'
                                    : effectiveAcc > 0
                                      ? 'text-slate-600'
                                      : 'text-slate-400',
                                ].join(' ')}
                              >
                                {accLabel}
                              </span>
                            )}
                          </div>

                          {/* 뒷면: 라벨 + '연습하기' 버튼 분리 */}
                          <div
                            className="absolute inset-0 rounded-[14px] px-1.5 py-1.5 flex flex-col items-center justify-between bg-gradient-to-b from-[#fffdf4] to-amber-100 border-2 border-amber-500 shadow-[0_3px_0_#d97706]"
                            style={{
                              backfaceVisibility: 'hidden',
                              transform: 'rotateY(180deg)',
                            }}
                          >
                            <span className="text-[11px] font-black text-amber-900 leading-tight pt-0.5">
                              {item.shortLabel}단계
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectStage(item.id);
                                onCloseWithAnimation();
                              }}
                              className="w-full rounded-[9px] py-1.5 px-1 bg-gradient-to-b from-emerald-400 to-emerald-500 hover:brightness-105 text-white text-[11.5px] font-black shadow-[0_2px_0_#047857] cursor-pointer active:translate-y-0.5"
                            >
                              연습하기
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end pt-0.5">
          <button
            type="button"
            disabled={claimState === 'forging'}
            onClick={onPrimaryAction}
            className={[
              'py-3 px-7 rounded-[18px] border-2 hover:brightness-105 disabled:opacity-65 disabled:cursor-not-allowed text-white font-black flex items-center justify-center gap-3 cursor-pointer active:translate-y-0.5 transition-all',
              claimState !== 'claimed' && allThreeStars
                ? 'border-amber-200 bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 shadow-[0_5px_0_#c2410c,0_12px_24px_rgba(234,88,12,0.35)]'
                : 'border-emerald-300 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 shadow-[0_5px_0_#047857,0_12px_24px_rgba(16,185,129,0.35)]',
            ].join(' ')}
          >
            <span className="text-base">
              {claimState === 'forging'
                ? '왕관 만드는 중…'
                : claimState === 'claimed'
                  ? `${nextRoundNumber}회차 시작(1단계 →)`
                  : allThreeStars
                    ? '꼬마 타자 마스터 왕관 받기'
                    : twoStarStageIdsCount > 0
                      ? hasUnplayedUnlocked
                        ? '빠른 단계부터 도전하기 →'
                        : '별 2개인 단계 재도전 →'
                      : '닫기'}
            </span>
            <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-white/25 border border-white/40">
              스페이스바
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

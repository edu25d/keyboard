import { useEffect, useRef, useState } from 'react';
import royalCrownImg from '../../assets/themes/royal_crown.png';
import {
  CURRICULUM_STAGES,
  evaluateMasteryGate,
  STAGE_GROUP_META,
  type StageGroup,
} from '../../constants/curriculum';
import { type SyllableTarget } from '../../engine/TypingEngine';
import { AcornIcon } from '../common/AcornIcon';

function getStageStars(
  stageId: string,
  clearedStageIds: ReadonlySet<string>,
  bestAccuracyByStage: Readonly<Record<string, number>>,
): 0 | 1 | 2 | 3 {
  if (!clearedStageIds.has(stageId)) return 0;
  const bestAcc = bestAccuracyByStage[stageId];
  if (bestAcc === undefined) return 2;
  return evaluateMasteryGate(bestAcc).stars;
}

const GROUP_BADGE_STYLE: Record<StageGroup, string> = {
  basic: 'bg-sky-100 text-sky-700',
  intermediate: 'bg-amber-100 text-amber-800',
  advanced: 'bg-rose-100 text-rose-700',
  practical: 'bg-emerald-100 text-emerald-700',
};

export interface StatsBarProps {
  currentStageId: string;
  stageTitle: string;
  unlockedStageIds: ReadonlySet<string>;
  clearedStageIds: ReadonlySet<string>;
  bestAccuracyByStage?: Readonly<Record<string, number>>;
  acornCount?: number;
  crownCount?: number;
  pouchBounceKey?: number;
  studentName: string;
  isSheetConnected?: boolean;
  queue: readonly SyllableTarget[];
  currentIndex: number;
  totalCount: number;
  isSessionCompleted: boolean;
  isMuted: boolean;
  onSelectStage: (stageId: string) => void;
  onOpenProfiles: () => void;
  onOpenEncyclopedia?: () => void;
  onOpenThemes?: () => void;
  onToggleMute: () => void;
  onDropdownOpenChange?: (open: boolean) => void;
}

export function StatsBar({
  currentStageId,
  stageTitle,
  unlockedStageIds,
  clearedStageIds,
  bestAccuracyByStage = {},
  acornCount = 0,
  crownCount = 0,
  pouchBounceKey = 0,
  studentName,
  isSheetConnected = false,
  queue,
  currentIndex,
  totalCount,
  isSessionCompleted,
  isMuted,
  onSelectStage,
  onOpenProfiles,
  onOpenEncyclopedia,
  onOpenThemes,
  onToggleMute,
  onDropdownOpenChange,
}: StatsBarProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const currentStageGroup =
    CURRICULUM_STAGES.find((s) => s.id === currentStageId)?.group ?? 'basic';
  const [selectedTabGroup, setSelectedTabGroup] =
    useState<StageGroup>(currentStageGroup);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onDropdownOpenChange?.(isDropdownOpen);
  }, [isDropdownOpen, onDropdownOpenChange]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  const currentGroupLabel =
    STAGE_GROUP_META.find((g) => g.id === currentStageGroup)?.label ?? '기초';
  const activeTabStages = CURRICULUM_STAGES.filter(
    (stage) => stage.group === selectedTabGroup,
  );
  const activeGroupStarsTotal = activeTabStages.length * 3;
  const activeGroupStarsEarned = activeTabStages.reduce(
    (sum, stage) =>
      sum + getStageStars(stage.id, clearedStageIds, bestAccuracyByStage),
    0,
  );

  // 세트(setIndex)별 → 항목(itemIndex) 단위로 진행 도트 그룹 생성
  const currentTargetItemIndex = queue[currentIndex]?.itemIndex;
  const progressSets = (() => {
    const setMap = new Map<
      number,
      Map<number, { itemIndex: number; completed: boolean }>
    >();
    for (const target of queue) {
      let itemsMap = setMap.get(target.setIndex);
      if (!itemsMap) {
        itemsMap = new Map();
        setMap.set(target.setIndex, itemsMap);
      }
      const existing = itemsMap.get(target.itemIndex);
      if (!existing) {
        itemsMap.set(target.itemIndex, {
          itemIndex: target.itemIndex,
          completed: target.completed,
        });
      } else {
        existing.completed = existing.completed && target.completed;
      }
    }
    return Array.from(setMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([setIndex, itemsMap]) => ({
        setIndex,
        items: Array.from(itemsMap.values()),
      }));
  })();

  return (
    <header className="flex items-center justify-between gap-3 px-5 py-2.5 bg-white/90 backdrop-blur-sm border-b border-slate-200/80 select-none">
      {/* 좌측: 로고 + 4대 영역 탭형 단계 드롭다운 (C안) */}
      <div className="relative flex items-center gap-2" ref={dropdownRef}>
        <span className="text-sm font-black tracking-tight text-amber-600 shrink-0 pl-0.5 pr-1">
          꼬마 타자
        </span>
        <button
          type="button"
          onClick={() => {
            setSelectedTabGroup(currentStageGroup);
            setIsDropdownOpen((prev) => !prev);
          }}
          aria-expanded={isDropdownOpen}
          aria-label="학습 단계 선택"
          className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg hover:bg-amber-50 border border-transparent hover:border-amber-200 text-sm sm:text-base font-bold text-slate-800 transition-colors cursor-pointer"
        >
          <span
            className={[
              'px-1.5 py-0.5 rounded-md text-[11px] font-extrabold shrink-0',
              GROUP_BADGE_STYLE[currentStageGroup],
            ].join(' ')}
          >
            {currentGroupLabel}
          </span>
          <span className="truncate max-w-[320px] lg:max-w-none">
            {stageTitle}
          </span>
          <span className="text-xs text-slate-500">▾</span>
        </button>

        {isDropdownOpen && (
          <div
            role="menu"
            className="absolute left-0 top-full mt-1.5 w-[420px] max-w-[calc(100vw-2rem)] rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
          >
            {/* 상단 4대 영역 탭 (소프트 세그먼트 + 내장 숙련도 게이지) + 모은 별 개수 */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100">
              <div
                role="tablist"
                aria-label="단계 영역"
                className="inline-flex items-center p-1 rounded-xl bg-slate-100 gap-0.5"
              >
                {STAGE_GROUP_META.map((groupMeta) => {
                  const isSelected = groupMeta.id === selectedTabGroup;
                  const groupStages = CURRICULUM_STAGES.filter(
                    (s) => s.group === groupMeta.id,
                  );
                  const clearedCount = groupStages.filter((s) =>
                    clearedStageIds.has(s.id),
                  ).length;
                  const progressPct =
                    groupStages.length > 0
                      ? Math.round((clearedCount / groupStages.length) * 100)
                      : 0;

                  return (
                    <button
                      key={groupMeta.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedTabGroup(groupMeta.id)}
                      className={[
                        'relative px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                        isSelected
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-700',
                      ].join(' ')}
                    >
                      <span>{groupMeta.label}</span>
                      <span className="absolute left-2 right-2 bottom-0.5 h-[2px] rounded-full bg-slate-200 overflow-hidden">
                        <span
                          className={[
                            'block h-full transition-all duration-300',
                            progressPct === 100
                              ? 'bg-emerald-500'
                              : 'bg-amber-400',
                          ].join(' ')}
                          style={{ width: `${progressPct}%` }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-semibold text-amber-600 tabular-nums shrink-0">
                ★ {activeGroupStarsEarned}/{activeGroupStarsTotal}
              </span>
            </div>

            {/* 단계 목록 (초록=완료 · 노랑=최신 도전 · 하늘=현재 선택) */}
            <div className="p-2.5 space-y-1">
              {activeTabStages.map((stage) => {
                const isCurrent = stage.id === currentStageId;
                const isUnlocked = unlockedStageIds.has(stage.id);
                const isCleared = clearedStageIds.has(stage.id);
                const isFrontier = isUnlocked && !isCleared;
                const stageStars = getStageStars(
                  stage.id,
                  clearedStageIds,
                  bestAccuracyByStage,
                );
                const isMilestone = stage.kind === 'integration';

                const withoutPrefix = stage.title.replace(/^\d+단계\s*·\s*/, '');
                const parenMatch = withoutPrefix.match(/^(.+?)\s*\(([^)]+)\)$/);
                const mainLabel = parenMatch ? parenMatch[1] : withoutPrefix;
                const subLabel = parenMatch ? parenMatch[2] : '';

                const nodeStyle = isCleared
                  ? 'bg-emerald-500 text-white font-bold'
                  : isFrontier
                    ? 'bg-amber-400 text-slate-900 ring-4 ring-amber-100 font-extrabold'
                    : 'bg-slate-100 text-slate-400 font-medium';

                return (
                  <button
                    key={stage.id}
                    type="button"
                    role="menuitem"
                    disabled={!isUnlocked}
                    onClick={() => {
                      onSelectStage(stage.id);
                      setIsDropdownOpen(false);
                    }}
                    className={[
                      'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition-colors group',
                      isCurrent
                        ? 'bg-sky-50 border-sky-200'
                        : 'border-transparent hover:bg-slate-50',
                      isUnlocked
                        ? 'cursor-pointer'
                        : 'opacity-45 cursor-not-allowed',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={[
                          'w-6 h-6 rounded-full flex items-center justify-center text-[11px] shrink-0 transition-transform',
                          isUnlocked && !isCurrent
                            ? 'group-hover:scale-105'
                            : '',
                          nodeStyle,
                        ].join(' ')}
                      >
                        {isCleared ? '✓' : stage.shortLabel}
                      </div>

                      <div className="min-w-0">
                        <div
                          className={[
                            'text-xs truncate',
                            isCurrent
                              ? 'font-extrabold text-slate-900'
                              : 'font-semibold text-slate-700 group-hover:text-slate-900',
                          ].join(' ')}
                        >
                          {mainLabel}
                        </div>
                        {subLabel && (
                          <div className="text-[11px] text-slate-400 truncate">
                            {subLabel}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isMilestone && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                          종합
                        </span>
                      )}
                      {(stageStars > 0 || isUnlocked) && (
                        <div
                          className="inline-flex items-center gap-0.5"
                          aria-label={`별 ${stageStars}개`}
                        >
                          {[1, 2, 3].map((starIdx) => (
                            <svg
                              key={starIdx}
                              className={[
                                'w-3.5 h-3.5',
                                starIdx <= stageStars
                                  ? 'text-amber-400'
                                  : 'text-slate-200',
                              ].join(' ')}
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 중앙: 세트·항목별 도트 프로그레스 */}
      <div
        className="flex items-center gap-2"
        role="progressbar"
        aria-label="세트별 진행도"
        aria-valuenow={Math.min(currentIndex, totalCount)}
        aria-valuemin={0}
        aria-valuemax={totalCount}
      >
        {progressSets.map((setGroup) => (
          <div
            key={setGroup.setIndex}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 border border-slate-200/70"
          >
            {setGroup.items.map((item) => {
              const isDone = isSessionCompleted || item.completed;
              const isCurrent =
                !isSessionCompleted &&
                !isDone &&
                item.itemIndex === currentTargetItemIndex;

              return (
                <span
                  key={item.itemIndex}
                  className={[
                    'w-2.5 h-2.5 rounded-full transition-all duration-200',
                    isDone
                      ? 'bg-emerald-500'
                      : isCurrent
                        ? 'bg-amber-400 ring-2 ring-amber-200 scale-115'
                        : 'bg-slate-300/80',
                  ].join(' ')}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* 우측: 학생 프로필, 도토리 주머니, 사운드 */}
      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold shrink-0">
        <button
          type="button"
          onClick={onOpenProfiles}
          title={
            studentName === '기본 학생'
              ? '클릭해서 내 이름으로 바꿀 수 있어요'
              : '사용자 변경 및 이름 관리'
          }
          className="h-8 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
        >
          <svg
            className="w-3.5 h-3.5 text-slate-500 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>{studentName}</span>
          {studentName === '기본 학생' && (
            <svg
              className="w-3 h-3 text-slate-400 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          )}
          {isSheetConnected && (
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
              title="선생님 시트에 기록 연결됨"
              aria-label="선생님 시트 연결됨"
            />
          )}
        </button>
        <button
          type="button"
          id="header-crown-encyclopedia"
          onClick={onOpenEncyclopedia}
          title="타자 도감"
          aria-label={`보유 왕관 ${crownCount}개 · 타자 도감 열기`}
          className="group relative h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 flex items-center gap-1 shadow-2xs tabular-nums transition-colors cursor-pointer"
        >
          <img
            src={royalCrownImg}
            alt=""
            aria-hidden="true"
            className="w-4 h-4 object-contain"
          />
          <span>{crownCount}</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-40"
          >
            타자 도감
          </span>
        </button>
        <button
          type="button"
          id="header-acorn-pouch"
          key={pouchBounceKey}
          onClick={onOpenThemes}
          title="도토리 상점"
          aria-label={`모은 도토리 ${acornCount}개 · 도토리 상점 열기`}
          className={[
            'group relative h-8 px-2.5 rounded-lg bg-amber-100 hover:bg-amber-200/90 border border-amber-300 text-amber-900 flex items-center gap-1 shadow-2xs tabular-nums transition-colors cursor-pointer',
            pouchBounceKey > 0 ? 'animate-pouch-bounce' : '',
          ].join(' ')}
        >
          <AcornIcon className="w-4 h-4" />
          <span>{acornCount}</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-40"
          >
            도토리 상점
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
          aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
          title={isMuted ? '소리 켜기' : '소리 끄기'}
        >
          {isMuted ? (
            <svg
              className="w-4 h-4 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          ) : (
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}

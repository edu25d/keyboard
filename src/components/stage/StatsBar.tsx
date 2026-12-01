import { useEffect, useRef, useState } from 'react';
import {
  CURRICULUM_STAGES,
  STAGE_GROUP_META,
  type StageGroup,
} from '../../constants/curriculum';
import { type SyllableTarget } from '../../engine/TypingEngine';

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
  studentName: string;
  queue: readonly SyllableTarget[];
  currentIndex: number;
  totalCount: number;
  isSessionCompleted: boolean;
  accuracy: number;
  streak: number;
  isMuted: boolean;
  onSelectStage: (stageId: string) => void;
  onOpenProfiles: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
}

export function StatsBar({
  currentStageId,
  stageTitle,
  unlockedStageIds,
  clearedStageIds,
  studentName,
  queue,
  currentIndex,
  totalCount,
  isSessionCompleted,
  accuracy,
  streak,
  isMuted,
  onSelectStage,
  onOpenProfiles,
  onToggleMute,
  onRestart,
}: StatsBarProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const currentStageGroup =
    CURRICULUM_STAGES.find((s) => s.id === currentStageId)?.group ?? 'basic';
  const [selectedTabGroup, setSelectedTabGroup] =
    useState<StageGroup>(currentStageGroup);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

  const currentGroupLabel =
    STAGE_GROUP_META.find((g) => g.id === currentStageGroup)?.label ?? '기초';
  const activeTabStages = CURRICULUM_STAGES.filter(
    (stage) => stage.group === selectedTabGroup,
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
        <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold shrink-0">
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
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl hover:bg-amber-50 border border-transparent hover:border-amber-200 text-sm sm:text-base font-bold text-slate-800 transition-colors cursor-pointer"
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
            {/* 상단 4대 영역 탭 + 범위 */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-b border-slate-200/80">
              <div
                role="tablist"
                aria-label="단계 영역"
                className="flex items-center gap-1"
              >
                {STAGE_GROUP_META.map((groupMeta) => {
                  const isSelected = groupMeta.id === selectedTabGroup;
                  return (
                    <button
                      key={groupMeta.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedTabGroup(groupMeta.id)}
                      className={[
                        'px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-500 hover:text-slate-800',
                      ].join(' ')}
                    >
                      {groupMeta.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-slate-400 font-medium">
                {activeTabStages[0]?.id}~
                {activeTabStages[activeTabStages.length - 1]?.id}단계
              </span>
            </div>

            {/* 여정 타임라인 리스트 */}
            <div className="px-4 py-3">
              {activeTabStages.map((stage, idx) => {
                const isCurrent = stage.id === currentStageId;
                const isUnlocked = unlockedStageIds.has(stage.id);
                const isCleared = clearedStageIds.has(stage.id);
                const isMilestone = stage.kind === 'integration';
                const isLast = idx === activeTabStages.length - 1;

                const withoutPrefix = stage.title.replace(/^\d+단계\s*·\s*/, '');
                const parenMatch = withoutPrefix.match(/^(.+?)\s*\(([^)]+)\)$/);
                const mainLabel = parenMatch ? parenMatch[1] : withoutPrefix;
                const subLabel = parenMatch ? parenMatch[2] : '';

                const nodeStyle = isCurrent
                  ? 'bg-amber-400 text-slate-900 ring-4 ring-amber-100 font-extrabold'
                  : isCleared
                    ? 'bg-emerald-500 text-white font-bold'
                    : isUnlocked
                      ? 'bg-white border-2 border-slate-300 text-slate-700 font-bold'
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
                      'w-full flex items-stretch gap-3 text-left group',
                      isUnlocked
                        ? 'cursor-pointer'
                        : 'opacity-50 cursor-not-allowed',
                    ].join(' ')}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={[
                          'w-6 h-6 rounded-full flex items-center justify-center text-[11px] shrink-0 transition-transform',
                          isUnlocked && !isCurrent
                            ? 'group-hover:scale-105'
                            : '',
                          nodeStyle,
                        ].join(' ')}
                      >
                        {isCleared && !isCurrent ? '✓' : stage.shortLabel}
                      </div>
                      {!isLast && (
                        <div className="w-px flex-1 bg-slate-200 my-1" />
                      )}
                    </div>

                    <div
                      className={[
                        'flex-1 flex items-center justify-between gap-2 min-w-0',
                        isLast ? 'pb-0.5' : 'pb-3',
                      ].join(' ')}
                    >
                      <div className="min-w-0">
                        <div
                          className={[
                            'text-xs truncate',
                            isCurrent
                              ? 'font-bold text-slate-900'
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

                      {isMilestone && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">
                          종합
                        </span>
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

      {/* 우측: 학생 프로필, 정확도, 연속 정답, 사운드/재시작 */}
      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold shrink-0">
        <button
          type="button"
          onClick={onOpenProfiles}
          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors cursor-pointer"
        >
          👤 {studentName}
        </button>
        <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 tabular-nums">
          정확도 {accuracy}%
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 tabular-nums">
          연속 {streak}타
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
        >
          {isMuted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
        >
          다시하기
        </button>
      </div>
    </header>
  );
}

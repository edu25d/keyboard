import { useEffect, useRef, useState } from 'react';
import {
  CURRICULUM_STAGES,
  STAGE_GROUP_META,
  type StageGroup,
} from '../../constants/curriculum';
import { SET_SIZE } from '../../engine/TypingEngine';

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

  const totalSets = Math.max(1, Math.ceil(totalCount / SET_SIZE));
  const currentStageGroup =
    CURRICULUM_STAGES.find((s) => s.id === currentStageId)?.group ?? 'basic';
  const currentGroupLabel =
    STAGE_GROUP_META.find((g) => g.id === currentStageGroup)?.label ?? '기초';

  return (
    <header className="flex items-center justify-between gap-3 px-5 py-2.5 bg-white/90 backdrop-blur-sm border-b border-slate-200/80 select-none">
      {/* 좌측: 로고 + 1줄 통합 단계 드롭다운 */}
      <div className="relative flex items-center gap-2" ref={dropdownRef}>
        <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold shrink-0">
          꼬마 타자
        </span>
        <button
          type="button"
          onClick={() => setIsDropdownOpen((prev) => !prev)}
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
          <span className="truncate max-w-[240px]">{stageTitle}</span>
          <span className="text-xs text-slate-500">▾</span>
        </button>

        {isDropdownOpen && (
          <div
            role="menu"
            className="absolute left-0 top-full mt-1.5 w-84 max-h-96 overflow-y-auto p-2 rounded-2xl bg-white border border-slate-200 shadow-xl z-50 space-y-2.5"
          >
            {STAGE_GROUP_META.map((groupMeta) => {
              const stagesInGroup = CURRICULUM_STAGES.filter(
                (stage) => stage.group === groupMeta.id,
              );

              return (
                <div key={groupMeta.id} className="space-y-0.5">
                  <div className="px-2 py-1 flex items-center gap-1.5">
                    <span
                      className={[
                        'px-2 py-0.5 rounded-md text-[11px] font-extrabold',
                        GROUP_BADGE_STYLE[groupMeta.id],
                      ].join(' ')}
                    >
                      {groupMeta.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {stagesInGroup[0]?.id}~
                      {stagesInGroup[stagesInGroup.length - 1]?.id}단계
                    </span>
                  </div>

                  {stagesInGroup.map((stage) => {
                    const isCurrent = stage.id === currentStageId;
                    const isUnlocked = unlockedStageIds.has(stage.id);
                    const isCleared = clearedStageIds.has(stage.id);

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
                          'w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold text-left transition-colors',
                          isCurrent
                            ? 'bg-amber-100 text-slate-900'
                            : isUnlocked
                              ? 'hover:bg-slate-50 text-slate-700 cursor-pointer'
                              : 'text-slate-400 cursor-not-allowed opacity-70',
                        ].join(' ')}
                      >
                        <span className="truncate">{stage.title}</span>
                        <span className="shrink-0 ml-2">
                          {!isUnlocked ? (
                            '🔒'
                          ) : isCleared ? (
                            <span className="text-emerald-600">✓</span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 중앙: 4칸 x 3묶음 도트 프로그레스 */}
      <div
        className="flex items-center gap-2"
        role="progressbar"
        aria-label="세트별 진행도"
        aria-valuenow={Math.min(currentIndex, totalCount)}
        aria-valuemin={0}
        aria-valuemax={totalCount}
      >
        {Array.from({ length: totalSets }).map((_, setIdx) => (
          <div
            key={setIdx}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 border border-slate-200/70"
          >
            {Array.from({ length: SET_SIZE }).map((__, itemOffset) => {
              const itemIdx = setIdx * SET_SIZE + itemOffset;
              if (itemIdx >= totalCount) return null;
              const isDone = isSessionCompleted || itemIdx < currentIndex;
              const isCurrent = !isSessionCompleted && itemIdx === currentIndex;

              return (
                <span
                  key={itemIdx}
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

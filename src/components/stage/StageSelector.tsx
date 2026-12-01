import {
  CURRICULUM_STAGES,
  STAGE_GROUP_META,
  type StageGroup,
} from '../../constants/curriculum';

export interface StageSelectorProps {
  currentStageId: string;
  unlockedStageIds: ReadonlySet<string>;
  clearedStageIds: ReadonlySet<string>;
  onSelectStage: (stageId: string) => void;
}

const GROUP_BADGE_STYLE: Record<StageGroup, string> = {
  basic: 'bg-sky-100 text-sky-700',
  intermediate: 'bg-amber-100 text-amber-800',
  advanced: 'bg-rose-100 text-rose-700',
  practical: 'bg-emerald-100 text-emerald-700',
};

export function StageSelector({
  currentStageId,
  unlockedStageIds,
  clearedStageIds,
  onSelectStage,
}: StageSelectorProps) {
  return (
    <nav
      aria-label="학습 단계 선택"
      className="flex items-center justify-start lg:justify-center gap-2.5 px-4 py-1.5 bg-white/75 border-b border-slate-200/70 select-none overflow-x-auto"
    >
      {STAGE_GROUP_META.map((groupMeta, groupIdx) => {
        const stagesInGroup = CURRICULUM_STAGES.filter(
          (stage) => stage.group === groupMeta.id,
        );

        return (
          <div
            key={groupMeta.id}
            className="flex items-center gap-1 shrink-0"
          >
            {groupIdx > 0 && (
              <span
                aria-hidden="true"
                className="w-px h-4 bg-slate-200 mr-1.5"
              />
            )}
            <span
              className={[
                'px-2 py-0.5 rounded-md text-[11px] font-extrabold tracking-tight mr-0.5',
                GROUP_BADGE_STYLE[groupMeta.id],
              ].join(' ')}
            >
              {groupMeta.label}
            </span>
            {stagesInGroup.map((stage) => {
              const isCurrent = stage.id === currentStageId;
              const isUnlocked = unlockedStageIds.has(stage.id);
              const isCleared = clearedStageIds.has(stage.id);
              const isWordOrSentence = stage.kind === 'integration';

              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => onSelectStage(stage.id)}
                  title={stage.title}
                  className={[
                    'px-2 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-0.5 shrink-0',
                    isCurrent
                      ? 'bg-amber-400 text-slate-900 shadow-sm scale-105'
                      : isUnlocked
                        ? isWordOrSentence
                          ? 'bg-emerald-50/80 hover:bg-emerald-100 text-slate-700 border border-emerald-200 cursor-pointer'
                          : 'bg-white hover:bg-amber-50 text-slate-700 border border-slate-200 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 border border-slate-200/60 cursor-not-allowed',
                  ].join(' ')}
                >
                  {!isUnlocked && (
                    <span className="text-[10px]" aria-hidden="true">
                      🔒
                    </span>
                  )}
                  {isUnlocked && isCleared && !isCurrent && (
                    <span className="text-emerald-600" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  <span>{stage.shortLabel}</span>
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

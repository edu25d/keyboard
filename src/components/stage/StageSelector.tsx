import { CURRICULUM_STAGES } from '../../constants/curriculum';

export interface StageSelectorProps {
  currentStageId: string;
  unlockedStageIds: ReadonlySet<string>;
  clearedStageIds: ReadonlySet<string>;
  onSelectStage: (stageId: string) => void;
}

export function StageSelector({
  currentStageId,
  unlockedStageIds,
  clearedStageIds,
  onSelectStage,
}: StageSelectorProps) {
  return (
    <nav
      aria-label="학습 단계 선택"
      className="flex items-center justify-start sm:justify-center gap-1.5 px-4 py-1.5 bg-white/75 border-b border-slate-200/70 select-none overflow-x-auto"
    >
      {CURRICULUM_STAGES.map((stage) => {
        const isCurrent = stage.id === currentStageId;
        const isUnlocked = unlockedStageIds.has(stage.id);
        const isCleared = clearedStageIds.has(stage.id);
        const isPillar = stage.kind === 'finger_pillar';

        return (
          <button
            key={stage.id}
            type="button"
            disabled={!isUnlocked}
            onClick={() => onSelectStage(stage.id)}
            title={stage.title}
            className={[
              'px-2.5 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 shrink-0',
              isCurrent
                ? 'bg-amber-400 text-slate-900 shadow-sm scale-105'
                : isUnlocked
                  ? isPillar
                    ? 'bg-rose-50/70 hover:bg-rose-100/80 text-slate-700 border border-rose-200 cursor-pointer'
                    : 'bg-white hover:bg-amber-50 text-slate-700 border border-slate-200 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200/60 cursor-not-allowed',
            ].join(' ')}
          >
            {!isUnlocked && <span aria-hidden="true">🔒</span>}
            {isUnlocked && isCleared && !isCurrent && (
              <span className="text-emerald-600" aria-hidden="true">
                ✓
              </span>
            )}
            <span>{stage.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}

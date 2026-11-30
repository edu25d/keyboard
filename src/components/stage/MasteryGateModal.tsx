import { useEffect } from 'react';
import {
  evaluateMasteryGate,
  type StageDefinition,
} from '../../constants/curriculum';
import { type StoryPanel } from '../../constants/stories';

export interface MasteryGateModalProps {
  visible: boolean;
  accuracy: number;
  streakMax: number;
  nextStage?: StageDefinition;
  storyPanel?: StoryPanel;
  onRetry: () => void;
  onNextStage: () => void;
}

export function MasteryGateModal({
  visible,
  accuracy,
  streakMax,
  nextStage,
  storyPanel,
  onRetry,
  onNextStage,
}: MasteryGateModalProps) {
  const evaluation = evaluateMasteryGate(accuracy);
  const canAdvance = visible && evaluation.passed && Boolean(nextStage);

  useEffect(() => {
    if (!canAdvance) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        onNextStage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canAdvance, onNextStage]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="세션 완료 결과"
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs pointer-events-auto"
    >
      <div className="w-full max-w-md mx-4 p-6 rounded-3xl bg-white border-3 border-amber-300 shadow-2xl text-center space-y-4 animate-stamp-bounce">
        {storyPanel && (
          <div className="flex flex-col items-center gap-2">
            <img
              src={storyPanel.image}
              alt={storyPanel.caption}
              className="w-28 h-28 rounded-2xl object-cover border-2 border-amber-200 shadow-sm"
            />
            <p className="text-xs font-bold text-amber-700">
              “{storyPanel.caption}”
            </p>
          </div>
        )}

        {/* 별점 표시 */}
        <div className="flex items-center justify-center gap-2 text-3xl">
          {[1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={idx <= evaluation.stars ? 'opacity-100' : 'opacity-25'}
            >
              ⭐
            </span>
          ))}
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-800">
            {evaluation.headline}
          </h2>
          <p className="text-sm text-slate-600">{evaluation.message}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 py-2">
          <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
            <div className="text-xs font-bold text-sky-600">정확도</div>
            <div className="text-2xl font-extrabold text-sky-800 tabular-nums">
              {accuracy}%
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200">
            <div className="text-xs font-bold text-orange-600">최고 연속</div>
            <div className="text-2xl font-extrabold text-orange-800 tabular-nums">
              {streakMax}타
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition-colors cursor-pointer"
          >
            다시 도전하기
          </button>
          {evaluation.passed && nextStage && (
            <button
              type="button"
              onClick={onNextStage}
              className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold shadow-md transition-colors cursor-pointer"
            >
              다음 단계 ({nextStage.shortLabel}) →
            </button>
          )}
        </div>
        {evaluation.passed && nextStage && (
          <p className="text-xs text-slate-500">
            <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
              스페이스 바
            </span>
            를 누르면 바로 다음 단계로 넘어가요!
          </p>
        )}
      </div>
    </div>
  );
}

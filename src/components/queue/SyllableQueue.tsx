import { type SyllableTarget } from '../../engine/TypingEngine';

export interface SyllableQueueProps {
  queue: readonly SyllableTarget[];
  currentSyllableIndex: number;
  currentStrokeIndex: number;
  morphingDisplayChar: string;
  isErrorState: boolean;
  isSessionCompleted: boolean;
}

export function SyllableQueue({
  queue,
  currentSyllableIndex,
  currentStrokeIndex,
  morphingDisplayChar,
  isErrorState,
  isSessionCompleted,
}: SyllableQueueProps) {
  const safeIndex = Math.min(currentSyllableIndex, Math.max(queue.length - 1, 0));
  const currentTarget = queue[safeIndex];

  const completedChips = queue.slice(Math.max(0, safeIndex - 2), safeIndex);
  const upcomingChips = isSessionCompleted
    ? []
    : queue.slice(safeIndex + 1, safeIndex + 3);

  const totalStrokes = currentTarget?.jamos.length ?? 0;

  return (
    <div
      className="flex items-center justify-center gap-3 select-none"
      aria-label="글자 연습 큐"
    >
      {/* 좌측 완료 축소 칩 (최대 2개) */}
      <div className="flex items-center justify-end gap-2 min-w-[132px]">
        {completedChips.map((chip) => (
          <div
            key={chip.id}
            className="relative flex flex-col items-center justify-center w-14 h-16 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-700 shadow-sm transition-all duration-300"
          >
            <span className="text-xl font-bold leading-none">{chip.char}</span>
            <span className="mt-1 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold leading-none animate-stamp-bounce">
              완료✓
            </span>
          </div>
        ))}
      </div>

      {/* 중앙 활성 모핑 카드 */}
      {currentTarget && (
        <div
          className={[
            'relative flex flex-col items-center justify-center w-28 h-32 rounded-3xl border-3 shadow-md transition-all duration-200',
            isSessionCompleted
              ? 'bg-emerald-50 border-emerald-500'
              : isErrorState
                ? 'bg-rose-50 border-rose-400'
                : 'bg-white border-amber-300',
          ].join(' ')}
        >
          {/* 배경 연한 워터마크 가이드 */}
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-6xl font-extrabold text-slate-200/80 pointer-events-none"
          >
            {currentTarget.char}
          </span>

          {/* 중앙 실시간 모핑 글자 */}
          <span
            className={[
              'relative z-10 text-6xl font-extrabold leading-none transition-transform duration-150',
              isSessionCompleted
                ? 'text-emerald-600'
                : isErrorState
                  ? 'text-rose-500'
                  : 'text-slate-800',
            ].join(' ')}
          >
            {isSessionCompleted ? currentTarget.char : morphingDisplayChar}
          </span>

          {/* 완료 도장 또는 타수 진행 도트 바 */}
          {isSessionCompleted ? (
            <span className="relative z-10 mt-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-bold animate-stamp-bounce">
              완료✓
            </span>
          ) : (
            <div
              className="relative z-10 mt-3 flex items-center gap-1.5"
              aria-label={`진행 타수 ${currentStrokeIndex}/${totalStrokes}`}
            >
              {Array.from({ length: totalStrokes }).map((_, idx) => {
                const filled = idx < currentStrokeIndex;
                const isCurrent = idx === currentStrokeIndex;
                return (
                  <span
                    key={idx}
                    className={[
                      'w-2.5 h-2.5 rounded-full transition-all duration-150',
                      filled
                        ? 'bg-emerald-500 scale-100'
                        : isCurrent
                          ? isErrorState
                            ? 'bg-rose-400 scale-110'
                            : 'bg-amber-400 scale-110'
                          : 'bg-slate-200',
                    ].join(' ')}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 우측 대기 칩 큐 (최대 2개) */}
      <div className="flex items-center justify-start gap-2 min-w-[132px]">
        {upcomingChips.map((chip, idx) => (
          <div
            key={chip.id}
            className={[
              'flex items-center justify-center w-14 h-16 rounded-2xl bg-white/80 border-2 border-slate-200 text-slate-500 shadow-sm transition-all duration-300',
              idx === 0 ? 'opacity-90 scale-95' : 'opacity-65 scale-90',
            ].join(' ')}
          >
            <span className="text-xl font-bold">{chip.char}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

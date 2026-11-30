import { type StoryPanel } from '../../constants/stories';
import { SET_SIZE, type SyllableTarget } from '../../engine/TypingEngine';
import { assembleHangul, decomposeText } from '../../utils/hangul';
import { getErrorOverlayStyle } from '../../utils/hangulErrorClip';

export interface StoryBreakInfo {
  panel: StoryPanel;
  completedSetNumber: number;
  nextSetNumber: number;
  onContinue: () => void;
}

export interface SyllableQueueProps {
  queue: readonly SyllableTarget[];
  currentSyllableIndex: number;
  currentStrokeIndex: number;
  morphingDisplayChar: string;
  errorJamo?: string;
  isErrorState: boolean;
  isSessionCompleted: boolean;
  storyBreak?: StoryBreakInfo;
}

export function SyllableQueue({
  queue,
  currentSyllableIndex,
  currentStrokeIndex,
  morphingDisplayChar,
  errorJamo = '',
  isErrorState,
  isSessionCompleted,
  storyBreak,
}: SyllableQueueProps) {
  if (storyBreak) {
    return (
      <div
        role="region"
        aria-label="세트 완료 스토리"
        onClick={storyBreak.onContinue}
        className="flex items-center gap-4 px-5 py-3 rounded-3xl bg-white/95 border-2 border-amber-300 shadow-lg max-w-lg select-none cursor-pointer animate-stamp-bounce"
      >
        <img
          src={storyBreak.panel.image}
          alt={storyBreak.panel.caption}
          className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-100 shadow-xs shrink-0"
        />
        <div className="space-y-1.5 text-left">
          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
            {storyBreak.completedSetNumber}세트 성공!
          </span>
          <p className="text-base font-extrabold text-slate-800 leading-snug">
            “{storyBreak.panel.caption}”
          </p>
          <p className="text-xs text-slate-600">
            <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
              스페이스 바
            </span>
            를 누르면 {storyBreak.nextSetNumber}세트가 시작돼요!
          </p>
        </div>
      </div>
    );
  }

  const safeIndex = Math.min(currentSyllableIndex, Math.max(queue.length - 1, 0));
  const currentSetIndex = Math.floor(safeIndex / SET_SIZE);
  const setStart = currentSetIndex * SET_SIZE;
  const setItems = queue.slice(setStart, setStart + SET_SIZE);
  const indexInSet = safeIndex - setStart;

  return (
    <div
      className="flex items-end justify-center gap-3 h-24 select-none"
      aria-label="글자 연습 큐"
    >
      {setItems.map((item, idx) => {
        const isCompleted = isSessionCompleted || idx < indexInSet;
        const isCurrent = !isSessionCompleted && idx === indexInSet;
        const totalStrokes = item.jamos.length;

        if (isCompleted) {
          return (
            <div
              key={item.id}
              className="flex items-center justify-center w-20 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-700 shadow-sm transition-all duration-300 ease-out"
            >
              <span className="text-xl font-extrabold leading-none">
                {item.char}
              </span>
            </div>
          );
        }

        if (isCurrent) {
          const activeErrorChar = isErrorState ? errorJamo || '✕' : '';
          const prefixJamos = morphingDisplayChar
            ? decomposeText(morphingDisplayChar)
            : [];
          const composedError =
            isErrorState && morphingDisplayChar && activeErrorChar !== '✕'
              ? assembleHangul([...prefixJamos, activeErrorChar])
              : '';
          const isSingleComposedError = composedError.length === 1;

          return (
            <div
              key={item.id}
              className={[
                'relative flex flex-col items-center w-20 h-24 rounded-3xl border-3 shadow-lg transition-all duration-300 ease-out',
                isErrorState
                  ? 'bg-rose-50 border-rose-400 ring-4 ring-rose-200/70'
                  : 'bg-white border-amber-400 ring-4 ring-amber-200/60',
              ].join(' ')}
            >
              {/* 글자 표시 영역 (워터마크 + 모핑 글자) */}
              <div className="relative flex-1 w-full flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center text-4xl font-extrabold text-slate-300 pointer-events-none"
                >
                  {item.char}
                </span>

                {isSingleComposedError ? (
                  <span className="relative z-10 inline-block text-4xl font-extrabold leading-none">
                    <span className="text-slate-800">{composedError}</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 text-rose-500"
                      style={getErrorOverlayStyle(
                        composedError,
                        prefixJamos,
                        activeErrorChar,
                      )}
                    >
                      {composedError}
                    </span>
                  </span>
                ) : (
                  <span className="relative z-10 flex items-center justify-center gap-0.5 font-extrabold leading-none transition-transform duration-150">
                    {morphingDisplayChar && (
                      <span
                        className={[
                          activeErrorChar ? 'text-2xl' : 'text-4xl',
                          'text-slate-800',
                        ].join(' ')}
                      >
                        {morphingDisplayChar}
                      </span>
                    )}
                    {activeErrorChar && (
                      <span
                        className={[
                          morphingDisplayChar ? 'text-2xl' : 'text-4xl',
                          'text-rose-500',
                        ].join(' ')}
                      >
                        {activeErrorChar}
                      </span>
                    )}
                  </span>
                )}
              </div>

              {/* 타수 진행 도트 바 */}
              <div
                className="relative z-10 flex items-center gap-1.5 pb-2.5"
                aria-label={`진행 타수 ${currentStrokeIndex}/${totalStrokes}`}
              >
                {Array.from({ length: totalStrokes }).map((_, strokeIdx) => {
                  const isActiveStroke = strokeIdx === currentStrokeIndex;
                  const isReached = strokeIdx <= currentStrokeIndex;
                  return (
                    <span
                      key={strokeIdx}
                      className={[
                        'w-2 h-2 rounded-full transition-all duration-150',
                        isActiveStroke && isErrorState
                          ? 'bg-rose-400 scale-110'
                          : isReached
                            ? 'bg-emerald-500'
                            : 'bg-slate-200',
                      ].join(' ')}
                    />
                  );
                })}
              </div>
            </div>
          );
        }

        // 대기 카드
        return (
          <div
            key={item.id}
            className="flex items-center justify-center w-20 h-24 rounded-2xl bg-white/85 border-2 border-slate-200 text-slate-500 shadow-sm transition-all duration-300 ease-out"
          >
            <span className="text-2xl font-bold">{item.char}</span>
          </div>
        );
      })}
    </div>
  );
}

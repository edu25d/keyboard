import { type StoryPanel } from '../../constants/stories';
import { type SyllableTarget } from '../../engine/TypingEngine';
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
  setMode?: 'syllable' | 'word' | 'item';
  storyBreak?: StoryBreakInfo;
  fontFamily?: string;
}

function displayChar(ch: string): string {
  return ch === ' ' ? '␣' : ch;
}

/**
 * 단일 음절의 워터마크 + 실시간 모핑 + 부분 오타 클리핑을 렌더링하는 공용 뷰.
 * 1음절 카드와 시안 B 단어 카드 내 활성 글자 슬롯이 동일 로직을 공유합니다.
 */
function ActiveSyllableGlyph({
  targetChar,
  morphingDisplayChar,
  errorJamo,
  isErrorState,
  textSizeClass,
  errorTextSizeClass,
  fontFamily,
}: {
  targetChar: string;
  morphingDisplayChar: string;
  errorJamo: string;
  isErrorState: boolean;
  textSizeClass: string;
  errorTextSizeClass: string;
  fontFamily?: string;
}) {
  const isSpace = targetChar === ' ';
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
    <div className="relative flex-1 w-full flex items-center justify-center">
      <span
        aria-hidden="true"
        className={[
          'absolute inset-0 flex items-center justify-center font-extrabold pointer-events-none',
          textSizeClass,
          isSpace ? 'text-sky-300' : 'text-slate-300',
        ].join(' ')}
      >
        {displayChar(targetChar)}
      </span>

      {isSingleComposedError ? (
        <span
          className={[
            'relative z-10 inline-block font-extrabold leading-none',
            textSizeClass,
          ].join(' ')}
        >
          <span className="text-slate-800">{composedError}</span>
          <span
            aria-hidden="true"
            className="absolute inset-0 text-rose-500"
            style={getErrorOverlayStyle(
              composedError,
              prefixJamos,
              activeErrorChar,
              fontFamily,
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
                activeErrorChar ? errorTextSizeClass : textSizeClass,
                'text-slate-800',
              ].join(' ')}
            >
              {morphingDisplayChar}
            </span>
          )}
          {activeErrorChar && (
            <span
              className={[
                morphingDisplayChar ? errorTextSizeClass : textSizeClass,
                'text-rose-500',
              ].join(' ')}
            >
              {activeErrorChar}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

export function SyllableQueue({
  queue,
  currentSyllableIndex,
  currentStrokeIndex,
  morphingDisplayChar,
  errorJamo = '',
  isErrorState,
  isSessionCompleted,
  setMode = 'syllable',
  storyBreak,
  fontFamily,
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
  const currentTarget = queue[safeIndex];
  const currentSetIndex = currentTarget?.setIndex ?? 0;
  const setTargets = queue.filter((t) => t.setIndex === currentSetIndex);

  // ---------------------------------------------------------------------------
  // 시안 B: 단어 카드형 (2단어 × 5세트, 한 상자 = 한 단어, 상태 전환 시 가로폭 고정)
  // ---------------------------------------------------------------------------
  if (setMode === 'word') {
    const wordGroups: Array<{ itemIndex: number; chars: SyllableTarget[] }> = [];
    for (const t of setTargets) {
      const last = wordGroups[wordGroups.length - 1];
      if (!last || last.itemIndex !== t.itemIndex) {
        wordGroups.push({ itemIndex: t.itemIndex, chars: [t] });
      } else {
        last.chars.push(t);
      }
    }

    return (
      <div
        className="flex items-end justify-center gap-4 min-h-24 select-none"
        aria-label="단어 연습 큐"
      >
        {wordGroups.map((group) => {
          const isWordCompleted =
            isSessionCompleted || group.chars.every((c) => c.completed);
          const isWordCurrent =
            !isSessionCompleted &&
            !isWordCompleted &&
            group.itemIndex === currentTarget?.itemIndex;

          if (isWordCompleted) {
            return (
              <div
                key={group.itemIndex}
                className="flex items-center justify-center px-4 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-700 shadow-sm transition-all duration-300 ease-out"
              >
                <div className="flex items-center justify-center">
                  {group.chars.map((ch) => (
                    <span
                      key={ch.id}
                      className="w-11 flex items-center justify-center text-xl font-extrabold leading-none"
                    >
                      {ch.char}
                    </span>
                  ))}
                </div>
              </div>
            );
          }

          if (isWordCurrent) {
            return (
              <div
                key={group.itemIndex}
                className={[
                  'relative flex flex-col items-center px-4 h-24 rounded-3xl border-3 shadow-lg transition-all duration-300 ease-out',
                  isErrorState
                    ? 'bg-rose-50 border-rose-400 ring-4 ring-rose-200/70'
                    : 'bg-white border-amber-400 ring-4 ring-amber-200/60',
                ].join(' ')}
              >
                <div className="flex-1 flex items-center justify-center">
                  {group.chars.map((ch) => {
                    const isCharDone = ch.completed;
                    const isCharCurrent = ch.id === currentTarget?.id;

                    if (isCharCurrent) {
                      return (
                        <div
                          key={ch.id}
                          className="w-11 h-full flex items-center justify-center"
                        >
                          <ActiveSyllableGlyph
                            targetChar={ch.char}
                            morphingDisplayChar={morphingDisplayChar}
                            errorJamo={errorJamo}
                            isErrorState={isErrorState}
                            textSizeClass="text-4xl"
                            errorTextSizeClass="text-2xl"
                            fontFamily={fontFamily}
                          />
                        </div>
                      );
                    }

                    return (
                      <span
                        key={ch.id}
                        className={[
                          'w-11 flex items-center justify-center text-4xl font-extrabold leading-none',
                          isCharDone ? 'text-slate-800' : 'text-slate-300',
                        ].join(' ')}
                      >
                        {ch.char}
                      </span>
                    );
                  })}
                </div>

                {/* 하단 음절별 타수 도트 묶음 */}
                <div className="relative z-10 flex items-center gap-2.5 pb-2.5">
                  {group.chars.map((ch) => {
                    const isCharDone = ch.completed;
                    const isCharCurrent = ch.id === currentTarget?.id;
                    return (
                      <div key={ch.id} className="flex items-center gap-1">
                        {ch.jamos.map((_, strokeIdx) => {
                          const isActiveStroke =
                            isCharCurrent && strokeIdx === currentStrokeIndex;
                          const isReached =
                            isCharDone ||
                            (isCharCurrent && strokeIdx <= currentStrokeIndex);
                          return (
                            <span
                              key={strokeIdx}
                              className={[
                                'w-1.5 h-1.5 rounded-full transition-all duration-150',
                                isActiveStroke && isErrorState
                                  ? 'bg-rose-400 scale-125'
                                  : isReached
                                    ? 'bg-emerald-500'
                                    : 'bg-slate-200',
                              ].join(' ')}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }

          // 대기 단어 카드 (활성 카드와 동일한 px-4 + w-11 슬롯 폭 유지)
          return (
            <div
              key={group.itemIndex}
              className="flex items-center justify-center px-4 h-24 rounded-2xl bg-white/85 border-2 border-slate-200 text-slate-400 shadow-sm transition-all duration-300 ease-out"
            >
              <div className="flex items-center justify-center">
                {group.chars.map((ch) => (
                  <span
                    key={ch.id}
                    className="w-11 flex items-center justify-center text-3xl font-bold leading-none"
                  >
                    {ch.char}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 어절·부호·문장형 ('item': 한 화면에 1항목씩, 하나의 통일된 카드 안에 표시)
  // ---------------------------------------------------------------------------
  if (setMode === 'item') {
    const visibleItems = setTargets.filter(
      (t) => t.itemIndex === currentTarget?.itemIndex,
    );
    const isLongSentence = visibleItems.length > 12;
    const slotWidthClass = isLongSentence ? 'w-9' : 'w-11';
    const glyphSizeClass = isLongSentence ? 'text-2xl' : 'text-4xl';
    const errorSizeClass = isLongSentence ? 'text-lg' : 'text-2xl';

    return (
      <div
        className="flex items-center justify-center min-h-24 select-none"
        aria-label="문장 연습 큐"
      >
        <div
          className={[
            'relative flex flex-col items-center px-6 py-3 rounded-3xl border-3 shadow-lg transition-all duration-300 ease-out max-w-3xl',
            isLongSentence ? 'min-h-24' : 'h-24',
            isErrorState
              ? 'bg-rose-50 border-rose-400 ring-4 ring-rose-200/70'
              : 'bg-white border-amber-400 ring-4 ring-amber-200/60',
          ].join(' ')}
        >
          <div className="flex-1 flex items-center justify-center flex-wrap gap-y-1">
            {visibleItems.map((ch) => {
              const isCharDone = isSessionCompleted || ch.completed;
              const isCharCurrent =
                !isSessionCompleted && ch.id === currentTarget?.id;
              const isSpace = ch.char === ' ';

              if (isCharCurrent) {
                return (
                  <div
                    key={ch.id}
                    className={[
                      slotWidthClass,
                      isLongSentence ? 'h-10' : 'h-full',
                      'flex items-center justify-center',
                    ].join(' ')}
                  >
                    <ActiveSyllableGlyph
                      targetChar={ch.char}
                      morphingDisplayChar={morphingDisplayChar}
                      errorJamo={errorJamo}
                      isErrorState={isErrorState}
                      textSizeClass={glyphSizeClass}
                      errorTextSizeClass={errorSizeClass}
                      fontFamily={fontFamily}
                    />
                  </div>
                );
              }

              return (
                <span
                  key={ch.id}
                  className={[
                    slotWidthClass,
                    'flex items-center justify-center font-extrabold leading-none',
                    glyphSizeClass,
                    isCharDone
                      ? isSpace
                        ? 'text-emerald-500'
                        : 'text-slate-800'
                      : isSpace
                        ? 'text-sky-300'
                        : 'text-slate-300',
                  ].join(' ')}
                >
                  {displayChar(ch.char)}
                </span>
              );
            })}
          </div>

          {/* 하단 타수 도트: 짧은 어절(<=12자)은 음절별 묶음, 긴 문장은 현재 글자 타수 도트 */}
          {!isSessionCompleted && currentTarget && (
            <div className="relative z-10 flex items-center gap-2.5 pt-1.5">
              {isLongSentence ? (
                <div className="flex items-center gap-1.5">
                  {currentTarget.jamos.map((_, strokeIdx) => {
                    const isActiveStroke = strokeIdx === currentStrokeIndex;
                    const isReached = strokeIdx <= currentStrokeIndex;
                    return (
                      <span
                        key={strokeIdx}
                        className={[
                          'w-1.5 h-1.5 rounded-full transition-all duration-150',
                          isActiveStroke && isErrorState
                            ? 'bg-rose-400 scale-125'
                            : isReached
                              ? 'bg-emerald-500'
                              : 'bg-slate-200',
                        ].join(' ')}
                      />
                    );
                  })}
                </div>
              ) : (
                visibleItems.map((ch) => {
                  const isCharDone = ch.completed;
                  const isCharCurrent = ch.id === currentTarget.id;
                  return (
                    <div key={ch.id} className="flex items-center gap-1">
                      {ch.jamos.map((_, strokeIdx) => {
                        const isActiveStroke =
                          isCharCurrent && strokeIdx === currentStrokeIndex;
                        const isReached =
                          isCharDone ||
                          (isCharCurrent && strokeIdx <= currentStrokeIndex);
                        return (
                          <span
                            key={strokeIdx}
                            className={[
                              'w-1.5 h-1.5 rounded-full transition-all duration-150',
                              isActiveStroke && isErrorState
                                ? 'bg-rose-400 scale-125'
                                : isReached
                                  ? 'bg-emerald-500'
                                  : 'bg-slate-200',
                            ].join(' ')}
                          />
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 자모형 ('syllable': 4음절씩)
  // ---------------------------------------------------------------------------
  const visibleItems = setTargets;
  const isLongSentence = false;
  const indexInVisible = visibleItems.findIndex(
    (t) => t.id === currentTarget?.id,
  );

  return (
    <div
      className={[
        'flex items-end justify-center flex-wrap select-none',
        isLongSentence ? 'gap-1.5 max-w-4xl' : 'gap-2.5 min-h-24',
      ].join(' ')}
      aria-label="글자 연습 큐"
    >
      {visibleItems.map((item, idx) => {
        const isCompleted = isSessionCompleted || idx < indexInVisible;
        const isCurrent = !isSessionCompleted && idx === indexInVisible;
        const totalStrokes = item.jamos.length;
        const isSpace = item.char === ' ';

        if (isCompleted) {
          return (
            <div
              key={item.id}
              className={[
                'flex items-center justify-center rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-700 shadow-sm transition-all duration-300 ease-out',
                isLongSentence ? 'w-11 h-10' : 'w-20 h-11',
              ].join(' ')}
            >
              <span
                className={[
                  'font-extrabold leading-none',
                  isLongSentence ? 'text-base' : 'text-xl',
                  isSpace ? 'text-emerald-500' : '',
                ].join(' ')}
              >
                {displayChar(item.char)}
              </span>
            </div>
          );
        }

        if (isCurrent) {
          return (
            <div
              key={item.id}
              className={[
                'relative flex flex-col items-center rounded-3xl border-3 shadow-lg transition-all duration-300 ease-out',
                isLongSentence ? 'w-14 h-20' : 'w-20 h-24',
                isErrorState
                  ? 'bg-rose-50 border-rose-400 ring-4 ring-rose-200/70'
                  : 'bg-white border-amber-400 ring-4 ring-amber-200/60',
              ].join(' ')}
            >
              <ActiveSyllableGlyph
                targetChar={item.char}
                morphingDisplayChar={morphingDisplayChar}
                errorJamo={errorJamo}
                isErrorState={isErrorState}
                textSizeClass={isLongSentence ? 'text-2xl' : 'text-4xl'}
                errorTextSizeClass="text-xl"
                fontFamily={fontFamily}
              />

              {/* 타수 진행 도트 바 */}
              <div
                className="relative z-10 flex items-center gap-1 pb-2"
                aria-label={`진행 타수 ${currentStrokeIndex}/${totalStrokes}`}
              >
                {Array.from({ length: totalStrokes }).map((_, strokeIdx) => {
                  const isActiveStroke = strokeIdx === currentStrokeIndex;
                  const isReached = strokeIdx <= currentStrokeIndex;
                  return (
                    <span
                      key={strokeIdx}
                      className={[
                        'w-1.5 h-1.5 rounded-full transition-all duration-150',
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

        return (
          <div
            key={item.id}
            className={[
              'flex items-center justify-center rounded-2xl bg-white/85 border-2 border-slate-200 shadow-sm transition-all duration-300 ease-out',
              isLongSentence ? 'w-12 h-16' : 'w-20 h-24',
              isSpace ? 'text-sky-300' : 'text-slate-500',
            ].join(' ')}
          >
            <span
              className={[
                'font-bold',
                isLongSentence ? 'text-lg' : 'text-2xl',
              ].join(' ')}
            >
              {displayChar(item.char)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { type StageThemeId } from '../../constants/stageThemes';
import { type StoryPanel } from '../../constants/stories';
import { type SyllableTarget } from '../../engine/TypingEngine';
import { assembleHangul, decomposeText } from '../../utils/hangul';
import { getErrorOverlayStyle } from '../../utils/hangulErrorClip';

interface CardThemeClasses {
  doneCard: string;
  currentCard: string;
  waitingCard: string;
  watermarkText: string;
  typedText: string;
  dotReached: string;
  dotPending: string;
  dotShape: string;
}

function getCardThemeClasses(
  stageThemeId: StageThemeId,
  isErrorState: boolean,
): CardThemeClasses {
  if (stageThemeId === 'cozy') {
    return {
      doneCard:
        'rounded-xl bg-[#fef3c7] border-2 border-[#d97706] text-[#92400e] shadow-[2px_3px_0_#d97706]',
      currentCard: isErrorState
        ? 'rounded-2xl bg-rose-50 border-2 border-rose-400 ring-4 ring-rose-200/70 shadow-lg'
        : 'rounded-2xl bg-[#fffdf7] border-2 border-[#92400e] shadow-[0_10px_24px_rgba(120,82,40,0.16),4px_5px_0_#d6b892]',
      waitingCard:
        'rounded-2xl bg-[#faf3e5] border-2 border-[#d6b892] text-[#a16207]/75 shadow-sm',
      watermarkText: 'text-[#78350f]/30',
      typedText: 'text-[#78350f]',
      dotReached: 'bg-[#0f766e]',
      dotPending: 'bg-[#e7d3b7]',
      dotShape: 'w-2 h-2 rounded-full',
    };
  }

  if (stageThemeId === 'cyber') {
    return {
      doneCard:
        'rounded-lg bg-emerald-500/15 border border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.3)]',
      currentCard: isErrorState
        ? 'rounded-2xl bg-rose-950/85 border-2 border-rose-400 ring-4 ring-rose-500/35 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
        : 'rounded-2xl bg-slate-900/80 backdrop-blur-md border-2 border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.45),inset_0_0_12px_rgba(34,211,238,0.15)]',
      waitingCard:
        'rounded-2xl bg-slate-800/65 border border-pink-500/45 text-pink-300/85 shadow-sm',
      watermarkText: 'text-cyan-200/35',
      typedText: 'text-cyan-50 drop-shadow-[0_0_8px_rgba(34,211,238,0.75)]',
      dotReached: 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]',
      dotPending: 'bg-slate-600/60',
      dotShape: 'w-2.5 h-1 rounded-full',
    };
  }

  if (stageThemeId === 'lofi') {
    return {
      doneCard:
        'rounded-xl bg-violet-400/20 border border-purple-400 text-purple-100 shadow-sm',
      currentCard: isErrorState
        ? 'rounded-3xl bg-rose-950/85 border-2 border-rose-400 ring-4 ring-rose-500/35 shadow-lg'
        : 'rounded-3xl bg-gradient-to-br from-[#2e1a47] to-[#1f1135] border-2 border-pink-400 shadow-[0_12px_28px_rgba(244,114,182,0.28)]',
      waitingCard:
        'rounded-2xl bg-[#2e1a47]/65 border border-purple-400/35 text-purple-200/80 shadow-sm',
      watermarkText: 'text-pink-100/35',
      typedText: 'text-pink-50',
      dotReached: 'bg-pink-400',
      dotPending: 'bg-purple-300/30',
      dotShape: 'w-1.5 h-2.5 rounded-full',
    };
  }

  return {
    doneCard:
      'rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-700 shadow-sm',
    currentCard: isErrorState
      ? 'rounded-3xl bg-rose-50 border-3 border-rose-400 ring-4 ring-rose-200/70 shadow-lg'
      : 'rounded-3xl bg-white border-3 border-amber-400 ring-4 ring-amber-200/60 shadow-lg',
    waitingCard:
      'rounded-2xl bg-white/85 border-2 border-slate-200 text-slate-500 shadow-sm',
    watermarkText: 'text-slate-300',
    typedText: 'text-slate-800',
    dotReached: 'bg-emerald-500',
    dotPending: 'bg-slate-200',
    dotShape: 'w-1.5 h-1.5 rounded-full',
  };
}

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
  stageThemeId?: StageThemeId;
  hitKey?: number;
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
  fontSizePx,
  errorFontSizePx,
  fontFamily,
  watermarkTextClass = 'text-slate-300',
  typedTextClass = 'text-slate-800',
}: {
  targetChar: string;
  morphingDisplayChar: string;
  errorJamo: string;
  isErrorState: boolean;
  textSizeClass: string;
  errorTextSizeClass: string;
  fontSizePx?: number;
  errorFontSizePx?: number;
  fontFamily?: string;
  watermarkTextClass?: string;
  typedTextClass?: string;
}) {
  const isSpace = targetChar === ' ';
  const mainFontStyle = fontSizePx ? { fontSize: `${fontSizePx}px` } : undefined;
  const errFontStyle = errorFontSizePx
    ? { fontSize: `${errorFontSizePx}px` }
    : undefined;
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
        style={mainFontStyle}
        className={[
          'absolute inset-0 flex items-center justify-center font-extrabold pointer-events-none',
          fontSizePx ? '' : textSizeClass,
          isSpace ? 'text-slate-300 scale-x-[0.7]' : watermarkTextClass,
        ].join(' ')}
      >
        {displayChar(targetChar)}
      </span>

      {isSingleComposedError ? (
        <span
          style={mainFontStyle}
          className={[
            'relative z-10 inline-block font-extrabold leading-none',
            fontSizePx ? '' : textSizeClass,
          ].join(' ')}
        >
          <span className={typedTextClass}>{composedError}</span>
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
              style={activeErrorChar ? errFontStyle : mainFontStyle}
              className={[
                fontSizePx
                  ? ''
                  : activeErrorChar
                    ? errorTextSizeClass
                    : textSizeClass,
                typedTextClass,
              ].join(' ')}
            >
              {morphingDisplayChar}
            </span>
          )}
          {activeErrorChar && (
            <span
              style={morphingDisplayChar ? errFontStyle : mainFontStyle}
              className={[
                fontSizePx
                  ? ''
                  : morphingDisplayChar
                    ? errorTextSizeClass
                    : textSizeClass,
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
  stageThemeId = 'default',
  hitKey = 0,
}: SyllableQueueProps) {
  const [isHitPulse, setIsHitPulse] = useState(false);

  useEffect(() => {
    if (hitKey <= 0 || stageThemeId === 'default') return;
    setIsHitPulse(true);
    const t = window.setTimeout(() => setIsHitPulse(false), 140);
    return () => window.clearTimeout(t);
  }, [hitKey, stageThemeId]);

  const cardTheme = getCardThemeClasses(stageThemeId, isErrorState);
  const hitPulseClass = isHitPulse ? 'scale-105 -translate-y-0.5' : '';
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
                className={[
                  'flex items-center justify-center px-4 h-11 transition-all duration-300 ease-out',
                  cardTheme.doneCard,
                ].join(' ')}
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
                  'relative flex flex-col items-center px-4 h-24 transition-all duration-150 ease-out',
                  cardTheme.currentCard,
                  hitPulseClass,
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
                            watermarkTextClass={cardTheme.watermarkText}
                            typedTextClass={cardTheme.typedText}
                          />
                        </div>
                      );
                    }

                    return (
                      <span
                        key={ch.id}
                        className={[
                          'w-11 flex items-center justify-center text-4xl font-extrabold leading-none',
                          isCharDone ? cardTheme.typedText : cardTheme.watermarkText,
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
                                'transition-all duration-150',
                                cardTheme.dotShape,
                                isActiveStroke && isErrorState
                                  ? 'bg-rose-400 scale-125'
                                  : isReached
                                    ? cardTheme.dotReached
                                    : cardTheme.dotPending,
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
              className={[
                'flex items-center justify-center px-4 h-24 transition-all duration-300 ease-out',
                cardTheme.waitingCard,
              ].join(' ')}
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
    const effectiveUnits = visibleItems.reduce(
      (sum, item) =>
        sum + (item.char === ' ' || /^[.,!?]$/.test(item.char) ? 0.4 : 1),
      0,
    );
    // 안전 최대 내부 폭(660px) 안에서 기본 40px 슬롯(34px 글씨)을 일관되게 유지하고,
    // 그보다 긴 문장만 비율에 맞춰 부드럽게 축소
    const unitSlotPx = Math.min(
      40,
      Math.max(24, Math.floor(660 / Math.max(1, effectiveUnits))),
    );
    const fontSizePx = Math.round(unitSlotPx * 0.85);
    const errorFontSizePx = Math.round(fontSizePx * 0.65);
    const compactSlotPx = Math.round(unitSlotPx * 0.4);
    const showSingleCharDots = effectiveUnits > 14.5;

    return (
      <div
        className="flex items-center justify-center min-h-24 select-none"
        aria-label="문장 연습 큐"
      >
        <div
          className={[
            'relative flex flex-col items-center px-7 py-3 h-24 min-w-[420px] max-w-[780px] transition-all duration-150 ease-out',
            cardTheme.currentCard,
            hitPulseClass,
          ].join(' ')}
        >
          <div className="flex-1 flex items-center justify-center flex-nowrap whitespace-nowrap">
            {visibleItems.map((ch) => {
              const isCharDone = isSessionCompleted || ch.completed;
              const isCharCurrent =
                !isSessionCompleted && ch.id === currentTarget?.id;
              const isSpace = ch.char === ' ';
              const isPunctuation = /^[.,!?]$/.test(ch.char);
              const charSlotPx =
                isSpace || isPunctuation ? compactSlotPx : unitSlotPx;

              if (isCharCurrent) {
                return (
                  <div
                    key={ch.id}
                    style={{ width: `${charSlotPx}px` }}
                    className="h-full flex items-center justify-center shrink-0"
                  >
                    <ActiveSyllableGlyph
                      targetChar={ch.char}
                      morphingDisplayChar={morphingDisplayChar}
                      errorJamo={errorJamo}
                      isErrorState={isErrorState}
                      textSizeClass=""
                      errorTextSizeClass=""
                      fontSizePx={fontSizePx}
                      errorFontSizePx={errorFontSizePx}
                      fontFamily={fontFamily}
                      watermarkTextClass={cardTheme.watermarkText}
                      typedTextClass={cardTheme.typedText}
                    />
                  </div>
                );
              }

              return (
                <span
                  key={ch.id}
                  style={{
                    width: `${charSlotPx}px`,
                    fontSize: `${fontSizePx}px`,
                  }}
                  className={[
                    'flex items-center font-extrabold leading-none shrink-0',
                    isPunctuation ? 'justify-start pl-0.5' : 'justify-center',
                    isSpace ? 'scale-x-[0.7]' : '',
                    isCharDone
                      ? isSpace
                        ? 'text-emerald-500'
                        : cardTheme.typedText
                      : isSpace
                        ? 'text-slate-300'
                        : cardTheme.watermarkText,
                  ].join(' ')}
                >
                  {displayChar(ch.char)}
                </span>
              );
            })}
          </div>

          {/* 하단 타수 도트: 가중 길이 <= 14.5는 전체 도트, 그 이상은 현재 글자 도트 */}
          {!isSessionCompleted && currentTarget && (
            <div className="relative z-10 flex items-center gap-2.5 pt-1.5">
              {showSingleCharDots ? (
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
                'flex items-center justify-center transition-all duration-300 ease-out',
                cardTheme.doneCard,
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
                'relative flex flex-col items-center transition-all duration-150 ease-out',
                isLongSentence ? 'w-14 h-20' : 'w-20 h-24',
                cardTheme.currentCard,
                hitPulseClass,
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
                watermarkTextClass={cardTheme.watermarkText}
                typedTextClass={cardTheme.typedText}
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
                        'transition-all duration-150',
                        cardTheme.dotShape,
                        isActiveStroke && isErrorState
                          ? 'bg-rose-400 scale-110'
                          : isReached
                            ? cardTheme.dotReached
                            : cardTheme.dotPending,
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
              'flex items-center justify-center transition-all duration-300 ease-out',
              cardTheme.waitingCard,
              isLongSentence ? 'w-12 h-16' : 'w-20 h-24',
              isSpace ? 'text-sky-300' : '',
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

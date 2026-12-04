import { useCallback, useEffect, useRef, useState } from 'react';
import acornIconImg from '../../assets/themes/acorn_icon.png';
import {
  evaluateMasteryGate,
  type StageDefinition,
} from '../../constants/curriculum';
import { type StoryPanel } from '../../constants/stories';
import { soundSynth } from '../../utils/soundSynth';
import { AcornIcon } from '../common/AcornIcon';

export interface AcornRewardBreakdown {
  total: number;
  passAcorn: number;
  accBonus: number;
  comboBonus: number;
}

/**
 * 스테이지 완료 시 도토리 보상 계산 (2안 기준):
 * - 통과(80%↑): 기본 +1
 * - 정확도 90%↑: +1
 * - 최고 연속 15타↑: +1
 */
export function calculateAcornReward(
  accuracy: number,
  streakMax: number,
  passed: boolean,
): AcornRewardBreakdown {
  if (!passed) {
    return { total: 0, passAcorn: 0, accBonus: 0, comboBonus: 0 };
  }
  const passAcorn = 1;
  const accBonus = accuracy >= 90 ? 1 : 0;
  const comboBonus = streakMax >= 15 ? 1 : 0;
  return {
    total: passAcorn + accBonus + comboBonus,
    passAcorn,
    accBonus,
    comboBonus,
  };
}

export interface MasteryGateModalProps {
  visible: boolean;
  accuracy: number;
  streakMax: number;
  nextStage?: StageDefinition;
  isRechallengeTrackEnd?: boolean;
  isSetJustCompleted?: boolean;
  roundNumber?: number;
  storyPanel?: StoryPanel;
  needsNamePrompt?: boolean;
  onSubmitStudentName?: (name: string) => void;
  onAcornLanded?: () => void;
  onRetry: () => void;
  onNextStage: () => void;
  onCompleteRechallenge?: () => void;
}

export function MasteryGateModal({
  visible,
  accuracy,
  streakMax,
  nextStage,
  isRechallengeTrackEnd = false,
  isSetJustCompleted = false,
  roundNumber = 1,
  storyPanel,
  needsNamePrompt = false,
  onSubmitStudentName,
  onAcornLanded,
  onRetry,
  onNextStage,
  onCompleteRechallenge,
}: MasteryGateModalProps) {
  const hasNextStage = Boolean(nextStage);
  const shouldGoToEncyclopedia = Boolean(
    onCompleteRechallenge &&
      (isSetJustCompleted || isRechallengeTrackEnd || !hasNextStage),
  );
  const evaluation = evaluateMasteryGate(
    accuracy,
    hasNextStage || shouldGoToEncyclopedia,
  );
  const reward = calculateAcornReward(accuracy, streakMax, evaluation.passed);
  const canAdvance =
    visible && evaluation.passed && (hasNextStage || shouldGoToEncyclopedia);

  const [revealedStars, setRevealedStars] = useState(0);
  const [displayAccuracy, setDisplayAccuracy] = useState(0);
  const [displayStreak, setDisplayStreak] = useState(0);
  const [showAccStamp, setShowAccStamp] = useState(false);
  const [showComboStamp, setShowComboStamp] = useState(false);
  const [showTray, setShowTray] = useState(false);
  const [isRevealComplete, setIsRevealComplete] = useState(false);
  const [isHarvesting, setIsHarvesting] = useState(false);
  const [promptName, setPromptName] = useState('');

  const overlayRef = useRef<HTMLDivElement>(null);
  const flyLayerRef = useRef<HTMLDivElement>(null);
  const acornRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const timersRef = useRef<number[]>([]);

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // 단계별 순차 연출: 별점 팝인 -> 정확도/콤보 카운트업 -> 도토리 도장 -> 버튼 잠금 해제
  useEffect(() => {
    if (!visible) {
      clearScheduled();
      setRevealedStars(0);
      setDisplayAccuracy(0);
      setDisplayStreak(0);
      setShowAccStamp(false);
      setShowComboStamp(false);
      setShowTray(false);
      setIsRevealComplete(false);
      setIsHarvesting(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setRevealedStars(evaluation.stars);
      setDisplayAccuracy(accuracy);
      setDisplayStreak(streakMax);
      setShowAccStamp(reward.accBonus > 0);
      setShowComboStamp(reward.comboBonus > 0);
      setShowTray(true);
      setIsRevealComplete(true);
      return;
    }

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    // 1. 통과 시 별점 순차 팝인 + 상승 차임 / 실패 시 카툰 트롬본 효과음
    if (evaluation.passed) {
      for (let i = 1; i <= evaluation.stars; i++) {
        schedule(() => {
          setRevealedStars(i);
          soundSynth.playStar(i);
        }, 280 + (i - 1) * 340);
      }
    } else {
      schedule(() => {
        setRevealedStars(evaluation.stars);
        soundSynth.playFailTrombone();
      }, 280);
    }

    // 2. 정확도 / 최고 연속 카운트업 (700ms ~ 1400ms)
    let rafId = 0;
    schedule(() => {
      const duration = 700;
      const startTime = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplayAccuracy(Math.round(accuracy * eased));
        setDisplayStreak(Math.round(streakMax * eased));
        if (t < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    }, 700);

    // 3. 카드별 도토리 도장 (+🌰1) + 효과음
    let nextTime = 1440;
    if (reward.accBonus > 0) {
      const t = nextTime;
      schedule(() => {
        setShowAccStamp(true);
        soundSynth.playAcornPop();
      }, t);
      nextTime += 280;
    }

    if (reward.comboBonus > 0) {
      const t = nextTime;
      schedule(() => {
        setShowComboStamp(true);
        soundSynth.playAcornPop();
      }, t);
      nextTime += 280;
    }

    // 4. 도토리 트레이 공개 및 다음/다시하기 버튼 잠금 해제
    schedule(() => {
      setShowTray(true);
      if (reward.total > 0 && reward.accBonus === 0 && reward.comboBonus === 0) {
        soundSynth.playAcornPop();
      }
      setIsRevealComplete(true);
    }, nextTime + 120);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearScheduled();
    };
  }, [
    visible,
    accuracy,
    streakMax,
    evaluation.passed,
    evaluation.stars,
    reward.accBonus,
    reward.comboBonus,
    reward.total,
    clearScheduled,
  ]);

  const startHarvestAndRun = useCallback(
    (afterHarvest: () => void) => {
      if (!isRevealComplete || isHarvesting) return;

      const pouchEl = document.getElementById('header-acorn-pouch');
      const overlayEl = overlayRef.current;
      const flyLayerEl = flyLayerRef.current;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (
        reward.total === 0 ||
        prefersReducedMotion ||
        !pouchEl ||
        !overlayEl ||
        !flyLayerEl
      ) {
        afterHarvest();
        return;
      }

      const sourceEls = acornRefs.current
        .slice(0, reward.total)
        .filter((el): el is HTMLSpanElement => el !== null);

      if (sourceEls.length === 0) {
        afterHarvest();
        return;
      }

      setIsHarvesting(true);
      const containerRect = overlayEl.getBoundingClientRect();
      const targetRect = pouchEl.getBoundingClientRect();
      const endX = targetRect.left + targetRect.width / 2 - containerRect.left;
      const endY = targetRect.top + targetRect.height / 2 - containerRect.top;

      let landedCount = 0;

      sourceEls.forEach((srcEl, idx) => {
        const launchTimer = window.setTimeout(() => {
          const srcRect = srcEl.getBoundingClientRect();
          const startX = srcRect.left + srcRect.width / 2 - containerRect.left;
          const startY = srcRect.top + srcRect.height / 2 - containerRect.top;
          const ctrlX = (startX + endX) / 2 + (startX < endX ? -40 : 40);
          const ctrlY = Math.min(startY, endY) - 65;

          srcEl.style.opacity = '0.25';

          const flyer = document.createElement('img');
          flyer.src = acornIconImg;
          flyer.alt = '';
          flyer.className =
            'absolute w-6 h-6 object-contain pointer-events-none drop-shadow-md select-none';
          flyer.style.left = `${startX}px`;
          flyer.style.top = `${startY}px`;
          flyer.style.transform = 'translate(-50%, -50%)';
          flyLayerEl.appendChild(flyer);

          const flyDuration = 500;
          const startTime = performance.now();

          const step = (now: number) => {
            const t = Math.min(1, (now - startTime) / flyDuration);
            const ease =
              t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const u = 1 - ease;
            const x = u * u * startX + 2 * u * ease * ctrlX + ease * ease * endX;
            const y = u * u * startY + 2 * u * ease * ctrlY + ease * ease * endY;
            const scale = 1 + Math.sin(ease * Math.PI) * 0.35 - ease * 0.2;

            flyer.style.left = `${x}px`;
            flyer.style.top = `${y}px`;
            flyer.style.transform = `translate(-50%, -50%) scale(${scale})`;

            if (t < 1) {
              window.requestAnimationFrame(step);
            } else {
              flyer.remove();
              soundSynth.playPouchCollect();
              onAcornLanded?.();
              landedCount += 1;
              if (landedCount === sourceEls.length) {
                const doneTimer = window.setTimeout(() => {
                  afterHarvest();
                }, 200);
                timersRef.current.push(doneTimer);
              }
            }
          };

          window.requestAnimationFrame(step);
        }, idx * 120);

        timersRef.current.push(launchTimer);
      });
    },
    [isRevealComplete, isHarvesting, reward.total, onAcornLanded],
  );

  // 연출 완료 전에는 스페이스바 조기 스킵 차단, Esc/외부 클릭 시 해당 단계 시작 화면으로 복귀
  const handleRestartCurrentStage = useCallback(() => {
    if (isHarvesting) return;
    if (isRevealComplete) {
      startHarvestAndRun(onRetry);
    } else {
      onRetry();
    }
  }, [isHarvesting, isRevealComplete, startHarvestAndRun, onRetry]);

  useEffect(() => {
    if (!visible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        handleRestartCurrentStage();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!isRevealComplete || isHarvesting) return;

        if (!evaluation.passed) {
          startHarvestAndRun(onRetry);
        } else if (canAdvance) {
          if (shouldGoToEncyclopedia && onCompleteRechallenge) {
            startHarvestAndRun(onCompleteRechallenge);
          } else if (nextStage) {
            startHarvestAndRun(onNextStage);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    visible,
    canAdvance,
    evaluation.passed,
    shouldGoToEncyclopedia,
    nextStage,
    isRevealComplete,
    isHarvesting,
    startHarvestAndRun,
    handleRestartCurrentStage,
    onRetry,
    onNextStage,
    onCompleteRechallenge,
  ]);

  if (!visible) return null;

  const summaryMessage =
    reward.total > 0
      ? `정확도 ${accuracy}%로 별 ${evaluation.stars}개와 도토리 ${reward.total}개를 모았어요!`
      : evaluation.message;

  const breakdownParts = [
    reward.passAcorn > 0 ? '기본 +1' : null,
    reward.accBonus > 0 ? '정확도 +1' : null,
    reward.comboBonus > 0 ? '연속 +1' : null,
  ].filter(Boolean);

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="세션 완료 결과"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleRestartCurrentStage();
        }
      }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs pointer-events-auto"
    >
      {/* 도토리 비행 레이어 (모달·배경 위) */}
      <div
        ref={flyLayerRef}
        className="absolute inset-0 z-50 pointer-events-none overflow-hidden"
      />

      <div className="w-full max-w-md mx-4 p-6 rounded-3xl bg-white border-3 border-amber-300 shadow-2xl text-center space-y-4 animate-stamp-bounce">
        {evaluation.passed && isSetJustCompleted && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 text-white text-xs font-black border border-amber-200 shadow-[0_2px_0_#b45309]">
            🎉 {roundNumber}회차 1~20단계 완주!
          </div>
        )}
        {evaluation.passed && storyPanel && (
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

        {/* 별점 순차 팝인 */}
        <div className="flex items-center justify-center gap-2 text-3xl h-9">
          {[1, 2, 3].map((idx) => {
            const isEarned = idx <= evaluation.stars;
            const isRevealed = idx <= revealedStars;
            return (
              <span
                key={idx}
                className={[
                  'inline-block',
                  isEarned && isRevealed ? 'animate-star-pop' : '',
                ].join(' ')}
              >
                <span
                  className={
                    isEarned && isRevealed
                      ? 'opacity-100'
                      : isEarned
                        ? 'opacity-0'
                        : 'opacity-20 grayscale'
                  }
                >
                  ⭐
                </span>
              </span>
            );
          })}
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-800">
            {evaluation.headline}
          </h2>
          <p className="text-sm text-slate-600">{summaryMessage}</p>
        </div>

        {/* 정확도 & 최고 연속 카드 + 원인-결과 도장 */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="relative p-3 rounded-2xl bg-sky-50 border border-sky-200">
            <div className="text-xs font-bold text-sky-600">정확도</div>
            <div className="text-2xl font-extrabold text-sky-800 tabular-nums">
              {displayAccuracy}%
            </div>
            {showAccStamp && reward.accBonus > 0 && (
              <span className="animate-badge-stamp absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[11px] font-extrabold shadow-sm inline-flex items-center gap-0.5">
                +<AcornIcon className="w-3.5 h-3.5" />1
              </span>
            )}
          </div>
          <div className="relative p-3 rounded-2xl bg-orange-50 border border-orange-200">
            <div className="text-xs font-bold text-orange-600">최고 연속</div>
            <div className="text-2xl font-extrabold text-orange-800 tabular-nums">
              {displayStreak}타
            </div>
            {showComboStamp && reward.comboBonus > 0 && (
              <span className="animate-badge-stamp absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[11px] font-extrabold shadow-sm inline-flex items-center gap-0.5">
                +<AcornIcon className="w-3.5 h-3.5" />1
              </span>
            )}
          </div>
        </div>

        {/* 도토리 획득 트레이 (통과 시에만 표시) */}
        {reward.total > 0 && (
          <div
            className={[
              'transition-all duration-300',
              showTray ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1',
            ].join(' ')}
          >
            <div className="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-800">
                {breakdownParts.join(' · ')}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: reward.total }).map((_, i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      acornRefs.current[i] = el;
                    }}
                    className="inline-flex items-center transition-opacity duration-150"
                  >
                    <AcornIcon className="w-5 h-5" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 시트 연동 시 아직 '기본 학생'이면 이름 또는 별명 입력 유도 */}
        {needsNamePrompt && onSubmitStudentName && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = promptName.trim();
              if (!trimmed) return;
              onSubmitStudentName(trimmed);
              setPromptName('');
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-left"
          >
            <p className="text-xs font-extrabold text-sky-900">
              이름 또는 별명을 알려주세요.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={promptName}
                onChange={(e) => setPromptName(e.target.value)}
                placeholder="예: 5번 민준"
                maxLength={20}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-sky-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                저장
              </button>
            </div>
          </form>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          {/* 미달성(재도전 필요)일 때만 다시 도전하기 버튼 표시 */}
          {!evaluation.passed && (
            <button
              type="button"
              disabled={!isRevealComplete || isHarvesting}
              onClick={() => startHarvestAndRun(onRetry)}
              className="inline-flex flex-col items-center justify-center gap-0.5 min-w-[140px] px-5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-45 disabled:cursor-not-allowed text-white shadow-md transition-all cursor-pointer"
            >
              <span className="text-sm font-bold leading-tight">
                다시 도전하기
              </span>
              <span className="text-[11px] font-semibold text-amber-100 leading-none">
                스페이스
              </span>
            </button>
          )}

          {/* 다음 단계 진행 또는 세트/재도전 트랙 완주 후 도감 이동 */}
          {evaluation.passed && (nextStage || shouldGoToEncyclopedia) && (
            <button
              type="button"
              disabled={!isRevealComplete || isHarvesting}
              onClick={() =>
                startHarvestAndRun(
                  shouldGoToEncyclopedia && onCompleteRechallenge
                    ? onCompleteRechallenge
                    : onNextStage,
                )
              }
              className="inline-flex flex-col items-center justify-center gap-0.5 min-w-[140px] px-5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-45 disabled:cursor-not-allowed text-white shadow-md transition-all cursor-pointer"
            >
              <span className="text-sm font-bold leading-tight">
                {shouldGoToEncyclopedia
                  ? '타자 도감으로 →'
                  : `다음 단계 (${nextStage?.shortLabel}) →`}
              </span>
              <span className="text-[11px] font-semibold text-emerald-100 leading-none">
                스페이스
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

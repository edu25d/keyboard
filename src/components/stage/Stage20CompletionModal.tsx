import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import acornIconImg from '../../assets/themes/acorn_icon.png';
import {
  CURRICULUM_STAGES,
  evaluateMasteryGate,
} from '../../constants/curriculum';
import { type StoryPanel } from '../../constants/stories';
import { soundSynth } from '../../utils/soundSynth';
import { calculateAcornReward } from './MasteryGateModal';
import { Stage20CelebrateCard } from './stage20/Stage20CelebrateCard';
import {
  CROWN_PRAISES,
  type EventPhase,
  RANK_TITLES,
} from './stage20/stage20Constants';
import { Stage20EncyclopediaShelf } from './stage20/Stage20EncyclopediaShelf';
import { Stage20MasterCard } from './stage20/Stage20MasterCard';

export interface Stage20CompletionModalProps {
  visible: boolean;
  accuracy: number;
  streakMax: number;
  bestAccuracyByStage: Readonly<Record<string, number>>;
  unlockedStageIds?: ReadonlySet<string>;
  crowns: number;
  initialDashboard?: boolean;
  storyPanel?: StoryPanel;
  needsNamePrompt?: boolean;
  onSubmitStudentName?: (name: string) => void;
  onAcornLanded?: () => void;
  onSelectStage: (stageId: string) => void;
  onStartRechallengeTrack: (stageIds: string[]) => void;
  onClaimCrown?: () => void;
  onCrownButtonBounce?: () => void;
  onRetry?: () => void;
  onClose?: () => void;
}

export function Stage20CompletionModal({
  visible,
  accuracy,
  streakMax,
  bestAccuracyByStage,
  unlockedStageIds,
  crowns,
  initialDashboard = false,
  storyPanel,
  needsNamePrompt = false,
  onSubmitStudentName,
  onAcornLanded,
  onSelectStage,
  onStartRechallengeTrack,
  onClaimCrown,
  onCrownButtonBounce,
  onClose,
}: Stage20CompletionModalProps) {
  const evaluation = evaluateMasteryGate(accuracy, false);
  const reward = calculateAcornReward(accuracy, streakMax, evaluation.passed);

  const [phase, setPhase] = useState<EventPhase>(() =>
    initialDashboard ? 'preview' : 'celebrate',
  );
  const [showCrownSide, setShowCrownSide] = useState(() => initialDashboard);
  const [flippedStageId, setFlippedStageId] = useState<string | null>(null);
  const [promptName, setPromptName] = useState('');
  const [claimState, setClaimState] = useState<'idle' | 'forging' | 'claimed'>(
    'idle',
  );
  const [harvestedStageIds, setHarvestedStageIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [forgeBurstKey, setForgeBurstKey] = useState(0);
  const [claimedRoundCrownCount, setClaimedRoundCrownCount] = useState<
    number | null
  >(null);
  const [closeTargetOffset, setCloseTargetOffset] = useState<{
    dx: number;
    dy: number;
  } | null>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const flyLayerRef = useRef<HTMLDivElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const dashboardShellRef = useRef<HTMLDivElement>(null);
  const leftMoverRef = useRef<HTMLDivElement>(null);
  const starFlyLayerRef = useRef<HTMLDivElement>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement>(null);
  const crownTargetRef = useRef<HTMLDivElement>(null);
  const stageTileRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const acornRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const timersRef = useRef<number[]>([]);
  const confettiRafRef = useRef<number | null>(null);
  const sparkRafRef = useRef<number | null>(null);

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (confettiRafRef.current !== null) {
      window.cancelAnimationFrame(confettiRafRef.current);
      confettiRafRef.current = null;
    }
    if (sparkRafRef.current !== null) {
      window.cancelAnimationFrame(sparkRafRef.current);
      sparkRafRef.current = null;
    }
  }, []);

  const stageItems = useMemo(() => {
    return CURRICULUM_STAGES.map((stage) => {
      const acc =
        stage.id === '20' && !initialDashboard
          ? Math.max(bestAccuracyByStage[stage.id] ?? 0, accuracy)
          : (bestAccuracyByStage[stage.id] ?? 0);
      const isThreeStars = acc >= 90;
      const isUnlocked = !unlockedStageIds || unlockedStageIds.has(stage.id);
      return {
        ...stage,
        acc,
        isThreeStars,
        isUnlocked,
      };
    });
  }, [bestAccuracyByStage, accuracy, initialDashboard, unlockedStageIds]);

  const twoStarStageIds = useMemo(
    () =>
      stageItems
        .filter((item) => !item.isThreeStars && item.isUnlocked)
        .map((i) => i.id),
    [stageItems],
  );
  const hasUnplayedUnlocked = useMemo(
    () => stageItems.some((item) => item.isUnlocked && item.acc === 0),
    [stageItems],
  );
  const threeStarCount = stageItems.filter((item) => item.isThreeStars).length;
  const allThreeStars = threeStarCount === stageItems.length;

  // 좌우 테두리 중간 지점에서 15° 상향, 85% 속도로 쏘아올리는 꽃가루 캐논
  const launchSideConfetti = useCallback(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = [
      '#fbbf24',
      '#10b981',
      '#38bdf8',
      '#f43f5e',
      '#a78bfa',
      '#fb923c',
      '#fde047',
    ];
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      color: string;
      rot: number;
      vRot: number;
      tilt: number;
      vTilt: number;
      gravity: number;
      drag: number;
      alpha: number;
    }> = [];

    const spawnCannon = (isLeft: boolean) => {
      const originX = isLeft ? 8 : 1368;
      const originY = 384;
      for (let i = 0; i < 95; i++) {
        const angle = isLeft
          ? -Math.PI * 0.363 + (Math.random() - 0.5) * 0.68
          : -Math.PI * 0.637 + (Math.random() - 0.5) * 0.68;
        const speed = (13 + Math.random() * 19) * 0.85;
        particles.push({
          x: originX,
          y: originY + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3.4,
          w: 8 + Math.random() * 8,
          h: 11 + Math.random() * 9,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          tilt: Math.random() * Math.PI,
          vTilt: 0.07 + Math.random() * 0.1,
          gravity: 0.28 + Math.random() * 0.1,
          drag: 0.982,
          alpha: 1,
        });
      }
    };

    spawnCannon(true);
    spawnCannon(false);

    const tick = () => {
      ctx.clearRect(0, 0, 1376, 768);
      let alive = 0;
      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;
        if (p.y > 670 && p.vy > 0) {
          p.alpha = Math.max(0, p.alpha - 0.03);
        }
        if (p.alpha > 0.02 && p.y < 810) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.tilt));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive > 0) {
        confettiRafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, 1376, 768);
        confettiRafRef.current = null;
      }
    };

    confettiRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    if (!visible) {
      clearScheduled();
      setPhase(initialDashboard ? 'preview' : 'celebrate');
      setShowCrownSide(initialDashboard);
      setFlippedStageId(null);
      setClaimState('idle');
      setHarvestedStageIds(new Set());
      setForgeBurstKey(0);
      setClaimedRoundCrownCount(null);
      setCloseTargetOffset(null);
      return;
    }

    if (initialDashboard) {
      clearScheduled();
      setFlippedStageId(null);
      setClaimState('idle');
      setHarvestedStageIds(new Set());
      setForgeBurstKey(0);
      setClaimedRoundCrownCount(null);
      setCloseTargetOffset(null);
      setShowCrownSide(true);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        setPhase('dashboard');
        return;
      }

      // 1) 먼저 중앙에 왕관 카드를 보여준 뒤
      setPhase('preview');

      // 2) 잠시 후 360° 회전 시작
      const spinTimer = window.setTimeout(() => {
        setPhase('spinning');
        soundSynth.playPowerUpSpin();
      }, 260);

      // 3) 회전이 마무리되면 좌측 이동 + 우측 도감 펼침
      const expandTimer = window.setTimeout(() => {
        setPhase('dashboard');
      }, 1110);

      timersRef.current.push(spinTimer, expandTimer);
      return () => clearScheduled();
    }

    setPhase('celebrate');
    setShowCrownSide(false);
    setFlippedStageId(null);
    setClaimState('idle');
    setHarvestedStageIds(new Set());
    setForgeBurstKey(0);
    setClaimedRoundCrownCount(null);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    soundSynth.playRoyalBrassFanfare();
    if (!prefersReducedMotion) {
      launchSideConfetti();
    }

    return () => clearScheduled();
  }, [visible, initialDashboard, clearScheduled, launchSideConfetti]);

  const triggerSpinAndExpand = useCallback(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setShowCrownSide(true);
      setPhase('dashboard');
      return;
    }

    setPhase('spinning');
    soundSynth.playPowerUpSpin();

    // 750ms 회전 중간 시점(375ms)에 왕관 카드로 교체
    const swapTimer = window.setTimeout(() => {
      setShowCrownSide(true);
    }, 375);

    // 회전 완료 후 약 500ms 대기하여 왕관 카드에 집중 -> 우측 도감 슬라이드
    const expandTimer = window.setTimeout(() => {
      setPhase('dashboard');
    }, 1250);

    timersRef.current.push(swapTimer, expandTimer);
  }, []);

  const handleOpenDashboard = useCallback(() => {
    if (phase !== 'celebrate') return;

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
      triggerSpinAndExpand();
      return;
    }

    const sourceEls = acornRefs.current
      .slice(0, reward.total)
      .filter((el): el is HTMLSpanElement => el !== null);

    if (sourceEls.length === 0) {
      triggerSpinAndExpand();
      return;
    }

    setPhase('harvesting');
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
        const ctrlX = (startX + endX) / 2 - 40;
        const ctrlY = Math.min(startY, endY) - 65;

        srcEl.style.opacity = '0.2';

        const flyer = document.createElement('img');
        flyer.src = acornIconImg;
        flyer.alt = '';
        flyer.className =
          'absolute w-6 h-6 object-contain pointer-events-none drop-shadow-md select-none';
        flyer.style.left = `${startX}px`;
        flyer.style.top = `${startY}px`;
        flyer.style.transform = 'translate(-50%, -50%)';
        flyLayerEl.appendChild(flyer);

        const flyDuration = 460;
        const startTime = performance.now();

        const step = (now: number) => {
          const t = Math.min(1, (now - startTime) / flyDuration);
          const ease =
            t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const u = 1 - ease;
          const x = u * u * startX + 2 * u * ease * ctrlX + ease * ease * endX;
          const y = u * u * startY + 2 * u * ease * ctrlY + ease * ease * endY;
          const scale = 1 + Math.sin(ease * Math.PI) * 0.35 - ease * 0.15;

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
              const spinDelay = window.setTimeout(triggerSpinAndExpand, 140);
              timersRef.current.push(spinDelay);
            }
          }
        };

        window.requestAnimationFrame(step);
      }, idx * 110);

      timersRef.current.push(launchTimer);
    });
  }, [phase, reward.total, onAcornLanded, triggerSpinAndExpand]);

  const launchForgeSparks = useCallback(() => {
    const canvas = sparkCanvasRef.current;
    const shellEl = dashboardShellRef.current;
    const crownEl = crownTargetRef.current;
    if (!canvas || !shellEl || !crownEl) return;

    const shellRect = shellEl.getBoundingClientRect();
    const crownRect = crownEl.getBoundingClientRect();
    canvas.width = shellEl.offsetWidth || 1190;
    canvas.height = shellEl.offsetHeight || 568;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleX = canvas.width / Math.max(1, shellRect.width);
    const scaleY = canvas.height / Math.max(1, shellRect.height);
    const cx = (crownRect.left - shellRect.left + crownRect.width / 2) * scaleX;
    const cy = (crownRect.top - shellRect.top + crownRect.height / 2) * scaleY;

    const colors = ['#fbbf24', '#fde047', '#ffffff', '#f59e0b'];
    const particles = Array.from({ length: 64 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 7.5;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        r: 2.5 + Math.random() * 3,
        color: colors[i % colors.length],
        life: 1,
      };
    });

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.vx *= 0.985;
        p.life -= 0.016;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (alive) {
        sparkRafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        sparkRafRef.current = null;
      }
    };

    sparkRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const handleClaimCrown = useCallback(() => {
    if (claimState !== 'idle' || !allThreeStars) return;

    setFlippedStageId(null);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const shellEl = dashboardShellRef.current;
    const flyLayerEl = starFlyLayerRef.current;
    const targetEl = crownTargetRef.current;

    const completeForge = () => {
      soundSynth.playCrownForgeFanfare();
      setForgeBurstKey((k) => k + 1);
      if (!prefersReducedMotion) {
        launchForgeSparks();
      }
      setClaimedRoundCrownCount(crowns + 1);
      setClaimState('claimed');
      onClaimCrown?.();
    };

    if (prefersReducedMotion || !shellEl || !flyLayerEl || !targetEl) {
      setHarvestedStageIds(new Set(stageItems.map((item) => item.id)));
      completeForge();
      return;
    }

    setClaimState('forging');

    const shellRect = shellEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const scaleX = (shellEl.offsetWidth || 1190) / Math.max(1, shellRect.width);
    const scaleY = (shellEl.offsetHeight || 568) / Math.max(1, shellRect.height);
    const toX = (targetRect.left - shellRect.left + targetRect.width / 2) * scaleX;
    const toY = (targetRect.top - shellRect.top + targetRect.height / 2) * scaleY;

    let landedCount = 0;

    stageItems.forEach((item, idx) => {
      const launchTimer = window.setTimeout(() => {
        soundSynth.playWaveStarTick(idx);
        setHarvestedStageIds((prev) => {
          const next = new Set(prev);
          next.add(item.id);
          return next;
        });

        const tileEl = stageTileRefs.current[item.id];
        if (!tileEl) {
          landedCount += 1;
          if (landedCount === stageItems.length) {
            completeForge();
          }
          return;
        }

        const tileRect = tileEl.getBoundingClientRect();
        const startX =
          (tileRect.left - shellRect.left + tileRect.width / 2) * scaleX;
        const startY =
          (tileRect.top - shellRect.top + tileRect.height / 2) * scaleY;
        const swirl = (idx % 2 === 0 ? -1 : 1) * 38;
        const ctrlX = (startX + toX) / 2 + swirl;
        const ctrlY = Math.min(startY, toY) - 85;

        const star = document.createElement('span');
        star.textContent = '★';
        star.className =
          'absolute text-[22px] text-amber-400 pointer-events-none select-none drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]';
        star.style.left = '0px';
        star.style.top = '0px';
        flyLayerEl.appendChild(star);

        const durationMs = 540;
        const startTime = performance.now();

        const step = (now: number) => {
          const t = Math.min(1, (now - startTime) / durationMs);
          const ease = 1 - Math.pow(1 - t, 3);
          const inv = 1 - ease;
          const x =
            inv * inv * startX + 2 * inv * ease * ctrlX + ease * ease * toX;
          const y =
            inv * inv * startY + 2 * inv * ease * ctrlY + ease * ease * toY;
          const scale = 1.15 - ease * 0.35;

          star.style.transform = `translate3d(${x - 11}px, ${y - 11}px, 0) scale(${scale}) rotate(${ease * 360}deg)`;
          star.style.opacity = t > 0.88 ? String((1 - t) / 0.12) : '1';

          if (t < 1) {
            window.requestAnimationFrame(step);
          } else {
            star.remove();
            landedCount += 1;
            if (landedCount === stageItems.length) {
              completeForge();
            }
          }
        };

        window.requestAnimationFrame(step);
      }, idx * 42);

      timersRef.current.push(launchTimer);
    });
  }, [
    claimState,
    allThreeStars,
    crowns,
    stageItems,
    onClaimCrown,
    launchForgeSparks,
  ]);

  const handleCloseWithAnimation = useCallback(() => {
    if (!onClose) return;
    if (
      claimState === 'forging' ||
      phase === 'closing_collapse' ||
      phase === 'closing_suck'
    ) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || phase !== 'dashboard') {
      clearScheduled();
      onClose();
      return;
    }

    clearScheduled();
    setFlippedStageId(null);
    setPhase('closing_collapse');

    const suckTimer = window.setTimeout(() => {
      const crownBtnEl = document.getElementById('header-crown-encyclopedia');
      const moverEl = leftMoverRef.current;
      const shellEl = dashboardShellRef.current;

      if (crownBtnEl && moverEl && shellEl) {
        const shellRect = shellEl.getBoundingClientRect();
        const btnRect = crownBtnEl.getBoundingClientRect();
        const cardRect = moverEl.getBoundingClientRect();

        const scaleX = (shellEl.offsetWidth || 1190) / Math.max(1, shellRect.width);
        const scaleY = (shellEl.offsetHeight || 568) / Math.max(1, shellRect.height);

        const btnCenterX =
          (btnRect.left - shellRect.left + btnRect.width / 2) * scaleX;
        const btnCenterY =
          (btnRect.top - shellRect.top + btnRect.height / 2) * scaleY;
        const cardCenterX =
          (cardRect.left - shellRect.left + cardRect.width / 2) * scaleX;
        const cardCenterY =
          (cardRect.top - shellRect.top + cardRect.height / 2) * scaleY;

        setCloseTargetOffset({
          dx: btnCenterX - cardCenterX,
          dy: btnCenterY - cardCenterY,
        });
      }

      setPhase('closing_suck');

      const bounceTimer = window.setTimeout(() => {
        onCrownButtonBounce?.();
      }, 390);

      const finishTimer = window.setTimeout(() => {
        onClose();
      }, 500);

      timersRef.current.push(bounceTimer, finishTimer);
    }, 580);

    timersRef.current.push(suckTimer);
  }, [onClose, claimState, phase, clearScheduled, onCrownButtonBounce]);

  const handlePrimaryDashboardAction = useCallback(() => {
    if (claimState === 'forging') return;
    if (claimState === 'claimed') {
      onSelectStage('1');
      handleCloseWithAnimation();
      return;
    }
    if (allThreeStars) {
      handleClaimCrown();
    } else if (twoStarStageIds.length > 0) {
      onStartRechallengeTrack(twoStarStageIds);
      handleCloseWithAnimation();
    } else if (onClose) {
      handleCloseWithAnimation();
    }
  }, [
    claimState,
    allThreeStars,
    handleClaimCrown,
    onSelectStage,
    onStartRechallengeTrack,
    twoStarStageIds,
    onClose,
    handleCloseWithAnimation,
  ]);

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

      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'celebrate') {
          handleOpenDashboard();
        } else if (phase === 'dashboard') {
          handlePrimaryDashboardAction();
        }
      } else if (e.code === 'Escape') {
        if (flippedStageId) {
          setFlippedStageId(null);
        } else if (onClose) {
          handleCloseWithAnimation();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    visible,
    phase,
    flippedStageId,
    handleOpenDashboard,
    handlePrimaryDashboardAction,
    handleCloseWithAnimation,
    onClose,
  ]);

  if (!visible) return null;

  const isSpinning =
    phase === 'spinning' || phase === 'dashboard' || phase === 'closing_collapse';
  const isExpanded = phase === 'dashboard';
  const isClosingCollapse = phase === 'closing_collapse';
  const isClosingSuck = phase === 'closing_suck';
  const displayCrowns =
    claimState === 'claimed' && claimedRoundCrownCount !== null
      ? claimedRoundCrownCount
      : crowns;
  const clampedCrownIndex = Math.min(5, Math.max(0, displayCrowns));
  const rankTitle = RANK_TITLES[clampedCrownIndex];
  const praiseMessage =
    claimState === 'claimed'
      ? `축하해요! ${rankTitle}로 승급했어요! 다음 왕관을 향해 출발해볼까요?`
      : allThreeStars
        ? displayCrowns === 0
          ? '1~20단계 별 3개를 모두 모았어요! 오른쪽 버튼을 눌러 첫 번째 왕관을 받아보세요!'
          : `1~20단계 별 3개를 모두 모았어요! 오른쪽 버튼을 눌러 ${displayCrowns + 1}번째 왕관을 받아보세요!`
        : displayCrowns === 0 && initialDashboard
          ? '1~20단계 별 3개를 모두 모아 첫 번째 왕관에 도전해보세요!'
          : CROWN_PRAISES[clampedCrownIndex];
  const gaugeLabel =
    claimState === 'forging'
      ? '✨ 별을 왕관으로 모으는 중…'
      : allThreeStars && claimState !== 'claimed'
        ? '👑 새 왕관 제련 준비!'
        : displayCrowns === 0
          ? '👑 첫 번째 왕관까지'
          : '👑 다음 왕관까지';
  const visibleThreeStarCount =
    claimState === 'claimed'
      ? 0
      : Math.max(0, threeStarCount - harvestedStageIds.size);
  const gaugePct = Math.round((visibleThreeStarCount / 20) * 100);
  const nextRoundNumber = displayCrowns + 1;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="20단계 1회독 완주 축하"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          handleCloseWithAnimation();
        }
      }}
      className={[
        'absolute inset-0 z-40 flex items-center justify-center pointer-events-auto transition-all duration-300',
        isClosingSuck
          ? 'bg-slate-900/0 backdrop-blur-none'
          : 'bg-slate-900/55 backdrop-blur-xs',
      ].join(' ')}
      style={{ perspective: '1500px' }}
    >
      {/* 좌우 테두리 중간 꽃가루 캔버스 */}
      <canvas
        ref={confettiCanvasRef}
        width={1376}
        height={768}
        className="absolute inset-0 w-full h-full pointer-events-none z-50"
      />

      {/* 도토리 비행 레이어 */}
      <div
        ref={flyLayerRef}
        className="absolute inset-0 z-50 pointer-events-none overflow-hidden"
      />

      <div
        ref={dashboardShellRef}
        key={`shell-${forgeBurstKey}`}
        className={[
          'relative flex items-center justify-center w-[1190px] h-[568px]',
          forgeBurstKey > 0 ? 'animate-forge-shake' : '',
        ].join(' ')}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* 파도 수확 별 비행 & 황금 제련 불꽃 스파크 레이어 */}
        <div
          ref={starFlyLayerRef}
          className="absolute inset-0 z-50 pointer-events-none overflow-hidden rounded-[30px]"
        >
          <canvas
            ref={sparkCanvasRef}
            width={1190}
            height={568}
            className="w-full h-full pointer-events-none"
          />
        </div>
        {/* 왼쪽 카드: 20단계 축하 -> 360도 회전 -> 꼬마 타자 마스터 왕관 */}
        <div
          ref={leftMoverRef}
          className="relative w-[400px] h-[568px] z-10"
          style={{
            transformStyle: 'preserve-3d',
            transition: isClosingSuck
              ? 'transform 480ms cubic-bezier(0.45, 0, 0.25, 1), opacity 380ms ease'
              : isClosingCollapse
                ? 'transform 550ms ease-out'
                : 'transform 700ms ease-out',
            transform:
              isClosingSuck && closeTargetOffset
                ? `translate3d(${395 + closeTargetOffset.dx}px, ${closeTargetOffset.dy}px, 0) scale(0.06)`
                : isClosingSuck
                  ? 'translateX(395px) scale(0.06)'
                  : isExpanded
                    ? 'translateX(0px)'
                    : 'translateX(395px)',
            opacity: isClosingSuck ? 0 : 1,
          }}
        >
          <div
            className={[
              'relative w-full h-full border-[3px] border-amber-400 bg-gradient-to-b from-[#fffdf4] via-amber-100 to-amber-200 overflow-hidden transition-all',
              isExpanded
                ? 'rounded-l-[30px] rounded-r-none border-r-2 border-r-amber-500 shadow-[-12px_26px_55px_rgba(0,0,0,0.28)]'
                : 'rounded-[30px] shadow-[0_26px_65px_rgba(0,0,0,0.38)]',
            ].join(' ')}
            style={{
              transformStyle: 'preserve-3d',
              transform: isSpinning ? 'rotateY(360deg)' : 'rotateY(0deg)',
              transitionDuration: isClosingSuck ? '480ms' : '750ms',
              transitionTimingFunction: isClosingSuck
                ? 'cubic-bezier(0.4, 0, 0.2, 1)'
                : 'cubic-bezier(0.34, 1.18, 0.64, 1)',
            }}
          >
            {!showCrownSide ? (
              <Stage20CelebrateCard
                storyPanel={storyPanel}
                accuracy={accuracy}
                streakMax={streakMax}
                rewardTotal={reward.total}
                acornRefs={acornRefs}
                needsNamePrompt={needsNamePrompt}
                onSubmitStudentName={onSubmitStudentName}
                promptName={promptName}
                onPromptNameChange={setPromptName}
                phase={phase}
                onOpenDashboard={handleOpenDashboard}
              />
            ) : (
              <Stage20MasterCard
                forgeBurstKey={forgeBurstKey}
                rankTitle={rankTitle}
                displayCrowns={displayCrowns}
                crownTargetRef={crownTargetRef}
                allThreeStars={allThreeStars}
                claimState={claimState}
                praiseMessage={praiseMessage}
                gaugeLabel={gaugeLabel}
                visibleThreeStarCount={visibleThreeStarCount}
                gaugePct={gaugePct}
              />
            )}
          </div>
        </div>

        <Stage20EncyclopediaShelf
          isExpanded={isExpanded}
          isClosingCollapse={isClosingCollapse}
          stageItems={stageItems}
          flippedStageId={flippedStageId}
          onSetFlippedStageId={setFlippedStageId}
          claimState={claimState}
          harvestedStageIds={harvestedStageIds}
          stageTileRefs={stageTileRefs}
          onSelectStage={onSelectStage}
          onClose={onClose}
          onCloseWithAnimation={handleCloseWithAnimation}
          onPrimaryAction={handlePrimaryDashboardAction}
          nextRoundNumber={nextRoundNumber}
          allThreeStars={allThreeStars}
          twoStarStageIdsCount={twoStarStageIds.length}
          hasUnplayedUnlocked={hasUnplayedUnlocked}
        />
      </div>
    </div>
  );
}

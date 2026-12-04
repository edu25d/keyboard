import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import acornIconImg from '../../assets/themes/acorn_icon.png';
import royalCrownImg from '../../assets/themes/royal_crown.png';
import {
  CURRICULUM_STAGES,
  evaluateMasteryGate,
} from '../../constants/curriculum';
import { type StoryPanel } from '../../constants/stories';
import { soundSynth } from '../../utils/soundSynth';
import { AcornIcon } from '../common/AcornIcon';
import { calculateAcornReward } from './MasteryGateModal';

type EventPhase =
  | 'celebrate'
  | 'harvesting'
  | 'preview'
  | 'spinning'
  | 'dashboard'
  | 'closing_collapse'
  | 'closing_suck';

const RANK_TITLES = [
  '도전자 다람쥐',
  '꼬마 타자 루키',
  '황금 손가락',
  '타자 챔피언',
  '키보드 달인',
  '전설의 타자 왕',
] as const;

const CROWN_PRAISES = [
  '온 키보드를 끝까지 돌았어요! 첫 왕관에 도전해요!',
  '대단해요! 첫 번째 왕관을 멋지게 차지했어요!',
  '벌써 두 번째 왕관! 손가락이 키보드 위를 날아다녀요!',
  '왕관 3개 달성! 우리 반 최고의 타자 챔피언이에요!',
  '왕관 4개! 눈 감고도 척척 치는 타자 달인이에요!',
  '전설의 타자 왕! 다람쥐 친구들이 모두 박수를 쳐요!',
] as const;

const SHELF_GROUPS = [
  {
    id: 'basic',
    label: '기초 자음\n1~6단계',
    tagClass: 'bg-sky-100 text-sky-700',
  },
  {
    id: 'intermediate',
    label: '기초 모음\n7~12단계',
    tagClass: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'advanced',
    label: '쌍자음\n13~16단계',
    tagClass: 'bg-rose-100 text-rose-700',
  },
  {
    id: 'practical',
    label: '실전 문장\n17~20단계',
    tagClass: 'bg-emerald-100 text-emerald-700',
  },
] as const;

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
              /* Step 1: 20단계 축하 카드 */
              <div className="h-full px-6 py-5 flex flex-col justify-between items-center text-center">
                <div className="flex flex-col items-center gap-2 w-full">
                  <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 text-white text-[12.5px] font-black border border-amber-200 shadow-[0_3px_0_#b45309]">
                    🎉 1~20단계 · 1회독 기본서 완주!
                  </span>

                  {storyPanel && (
                    <img
                      src={storyPanel.image}
                      alt={storyPanel.caption}
                      className="w-[96px] h-[96px] rounded-[22px] object-cover border-[3px] border-amber-400 shadow-lg"
                    />
                  )}

                  <div>
                    <h2 className="text-[22px] font-black text-slate-900 tracking-tight">
                      온 키보드 1바퀴 완주!
                    </h2>
                    <p className="text-[12.5px] font-bold text-amber-900 mt-0.5">
                      한글 건반 20조각을 끝까지 다 돌았어요
                    </p>
                  </div>

                  <div className="text-[22px] tracking-widest leading-none">
                    ⭐⭐⭐
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 w-full">
                  <div className="p-2.5 rounded-2xl bg-gradient-to-b from-sky-50 to-sky-100 border-2 border-sky-200">
                    <div className="text-[11px] font-extrabold text-sky-600">
                      20단계 정확도
                    </div>
                    <div className="text-[23px] font-black text-sky-700 tabular-nums leading-tight">
                      {accuracy}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-gradient-to-b from-orange-50 to-orange-100 border-2 border-orange-200">
                    <div className="text-[11px] font-extrabold text-orange-600">
                      최고 연속
                    </div>
                    <div className="text-[23px] font-black text-orange-700 tabular-nums leading-tight">
                      {streakMax}타
                    </div>
                  </div>
                </div>

                {reward.total > 0 && (
                  <div className="w-full px-3.5 py-2 rounded-2xl bg-white/90 border-2 border-amber-200 flex items-center justify-between text-[12.5px] font-extrabold text-amber-900">
                    <span>20단계 완료 보상</span>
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
                )}

                {needsNamePrompt && onSubmitStudentName && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = promptName.trim();
                      if (!trimmed) return;
                      onSubmitStudentName(trimmed);
                      setPromptName('');
                    }}
                    className="w-full px-3 py-1.5 rounded-2xl bg-sky-50 border border-sky-200 flex gap-2"
                  >
                    <input
                      type="text"
                      value={promptName}
                      onChange={(e) => setPromptName(e.target.value)}
                      placeholder="이름/별명 입력 (예: 민준)"
                      maxLength={20}
                      className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-sky-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg bg-sky-500 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      저장
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  disabled={phase === 'harvesting'}
                  onClick={handleOpenDashboard}
                  className="w-full py-2.5 px-6 rounded-[18px] border-2 border-emerald-300 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 hover:brightness-105 disabled:opacity-60 text-white font-black shadow-[0_5px_0_#047857,0_12px_24px_rgba(16,185,129,0.35)] flex items-center justify-center gap-3 cursor-pointer active:translate-y-0.5 transition-all"
                >
                  <span className="text-[15px]">
                    {phase === 'harvesting'
                      ? '도토리 모으는 중…'
                      : '도감 열기 →'}
                  </span>
                  <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-white/25 border border-white/40">
                    스페이스 바
                  </span>
                </button>
              </div>
            ) : (
              /* Step 2: 왼쪽 카드 (박스 없는 칭호 + 부채꼴 왕관 + 다음/첫 왕관 게이지) */
              <div className="relative h-full px-6 py-5 flex flex-col justify-between items-center text-center overflow-hidden">
                {forgeBurstKey > 0 && (
                  <div
                    key={`flash-${forgeBurstKey}`}
                    className="animate-forge-flash absolute inset-0 pointer-events-none z-30"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 44%, #ffffff 0%, rgba(254, 240, 138, 0.85) 40%, transparent 75%)',
                    }}
                  />
                )}
                {/* 상단: 박스 없는 순수 칭호 + 축하 반짝이/빛 스윕 */}
                <div className="relative flex items-center justify-center pt-2 pb-0.5 mt-1 w-full">
                  <span
                    className="animate-crown-twinkle absolute left-8 top-2 text-lg text-amber-500 pointer-events-none"
                    style={{ animationDelay: '0s' }}
                  >
                    ✨
                  </span>
                  <span
                    className="animate-crown-twinkle absolute right-9 top-2.5 text-base text-amber-400 pointer-events-none"
                    style={{ animationDelay: '0.45s' }}
                  >
                    ✦
                  </span>
                  <span
                    className="animate-crown-twinkle absolute left-14 bottom-0 text-xs text-amber-500 pointer-events-none"
                    style={{ animationDelay: '0.9s' }}
                  >
                    ★
                  </span>
                  <span
                    className="animate-crown-twinkle absolute right-14 bottom-0.5 text-sm text-amber-600 pointer-events-none"
                    style={{ animationDelay: '1.3s' }}
                  >
                    ✨
                  </span>
                  <div
                    key={`rank-${forgeBurstKey}`}
                    data-text={rankTitle}
                    className={[
                      'rank-title-shimmer relative text-[29px] font-black tracking-tight bg-gradient-to-b from-amber-700 via-amber-600 to-amber-900 bg-clip-text text-transparent drop-shadow-[0_2px_0_rgba(255,255,255,0.9)] z-10',
                      forgeBurstKey > 0
                        ? 'animate-rank-flip-up'
                        : 'animate-rank-pop',
                    ].join(' ')}
                  >
                    {rankTitle}
                  </div>
                </div>

                {/* 중앙: 부채꼴 왕관 (80% 크기) + 칭찬 멘트 */}
                <div className="relative w-full flex-1 flex flex-col items-center justify-center">
                  {displayCrowns > 0 && (
                    <>
                      <div
                        className="animate-crown-sunburst absolute w-[250px] h-[250px] rounded-full pointer-events-none"
                        style={{
                          background:
                            'repeating-conic-gradient(from 0deg, rgba(251, 191, 36, 0.34) 0deg 14deg, rgba(251, 191, 36, 0) 14deg 28deg)',
                          WebkitMaskImage:
                            'radial-gradient(circle, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 70%)',
                          maskImage:
                            'radial-gradient(circle, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 70%)',
                        }}
                      />
                      <span
                        className="animate-crown-twinkle absolute top-3 left-10 text-amber-200 text-base pointer-events-none z-10"
                        style={{ textShadow: '0 0 8px #f59e0b' }}
                      >
                        ✦
                      </span>
                      <span
                        className="animate-crown-twinkle absolute top-6 right-9 text-amber-200 text-xl pointer-events-none z-10"
                        style={{
                          animationDelay: '0.5s',
                          textShadow: '0 0 8px #f59e0b',
                        }}
                      >
                        ✦
                      </span>
                    </>
                  )}

                  {forgeBurstKey > 0 && (
                    <div
                      key={`shockwave-${forgeBurstKey}`}
                      className="animate-forge-shockwave absolute w-[140px] h-[140px] rounded-full border-4 border-amber-400 pointer-events-none z-10"
                    />
                  )}

                  {/* 부채꼴 왕관 배치 */}
                  <div
                    ref={crownTargetRef}
                    key={`crown-${forgeBurstKey}`}
                    className={[
                      'relative z-10 flex flex-col items-center justify-center',
                      forgeBurstKey > 0
                        ? 'animate-crown-forge-land'
                        : 'animate-crown-float',
                    ].join(' ')}
                  >
                    {displayCrowns === 0 ? (
                      <>
                        <img
                          src={royalCrownImg}
                          alt="첫 왕관 실루엣"
                          className="w-[150px] h-auto object-contain grayscale opacity-45 drop-shadow-md pointer-events-none"
                        />
                        <span
                          className={[
                            'mt-2 px-3.5 py-1 rounded-full border text-xs font-black shadow-2xs',
                            allThreeStars
                              ? 'bg-amber-200/90 border-amber-400 text-amber-900'
                              : 'bg-white/75 border-amber-300/90 text-amber-800',
                          ].join(' ')}
                        >
                          {allThreeStars
                            ? '✨ 왕관 제련 준비!'
                            : '🔒 첫 왕관 도전 중'}
                        </span>
                      </>
                    ) : displayCrowns === 1 ? (
                      <img
                        src={royalCrownImg}
                        alt="꼬마 타자 마스터 왕관"
                        className="w-[160px] h-auto object-contain drop-shadow-[0_10px_15px_rgba(146,64,14,0.34)] pointer-events-none"
                      />
                    ) : (
                      <div className="flex items-center justify-center">
                        {Array.from({ length: Math.min(5, displayCrowns) }).map(
                          (_, i, arr) => {
                            const width = arr.length <= 3 ? 118 : 98;
                            const spread =
                              arr.length === 2 ? 12 : arr.length === 3 ? 11 : 8;
                            const offset = i - (arr.length - 1) / 2;
                            const deg = offset * spread;
                            const y = Math.abs(offset) * 8;
                            const z = arr.length - Math.abs(Math.round(offset));
                            const ml =
                              i === 0 ? 0 : arr.length <= 3 ? -38 : -42;
                            return (
                              <div
                                key={i}
                                style={{
                                  marginLeft: `${ml}px`,
                                  transform: `translateY(${y}px) rotate(${deg}deg)`,
                                  zIndex: z,
                                }}
                              >
                                <img
                                  src={royalCrownImg}
                                  alt="꼬마 타자 마스터 왕관"
                                  style={{ width: `${width}px` }}
                                  className="h-auto object-contain drop-shadow-[0_10px_15px_rgba(146,64,14,0.34)] pointer-events-none"
                                />
                              </div>
                            );
                          },
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5 z-10 px-1.5">
                    <div className="flex items-center justify-center gap-1.5 text-[19px] font-black text-amber-900 tracking-tight">
                      <span>
                        {displayCrowns > 0
                          ? `꼬마 타자 마스터 왕관 ${displayCrowns}개`
                          : '꼬마 타자 마스터 왕관'}
                      </span>
                      {claimState === 'claimed' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-black">
                          +1 왕관!
                        </span>
                      )}
                    </div>
                    <div className="text-[12.5px] font-extrabold text-amber-800 mt-1.5 leading-snug">
                      {praiseMessage}
                    </div>
                  </div>
                </div>

                {/* 하단: 첫 번째 / 다음 왕관 게이지 */}
                <div className="w-full rounded-[18px] bg-white/90 border-2 border-amber-200 px-4 py-3 shadow-xs">
                  <div className="flex items-center justify-between text-[12.5px] font-black text-amber-900 mb-2">
                    <span>{gaugeLabel}</span>
                    <span className="text-amber-600 tabular-nums">
                      {visibleThreeStarCount} / 20
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-300"
                      style={{ width: `${gaugePct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 오른쪽 대시보드: 4영역 선반형 도감 + 3D 회전 카드 */}
        <div
          className={[
            'w-[790px] h-[568px] overflow-hidden z-[5] rounded-r-[30px]',
            isExpanded ? 'pointer-events-auto' : 'pointer-events-none',
          ].join(' ')}
        >
          <div
            style={{
              transitionDuration: isClosingCollapse ? '550ms' : '700ms',
            }}
            className={[
              'w-[790px] h-[568px] bg-gradient-to-b from-white to-slate-50 border-[3px] border-amber-400 border-l-0 rounded-r-[30px] px-6 py-4 flex flex-col justify-between gap-3 shadow-[20px_26px_65px_rgba(0,0,0,0.3)] transition-all ease-out',
              isExpanded
                ? 'translate-x-0 opacity-100'
                : '-translate-x-full opacity-0',
            ].join(' ')}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  1~20단계 나의 타자 도감
                </h3>
                <p className="text-xs font-bold text-slate-500">
                  카드를 누르면 뒤집히며 연습 버튼이 나와요
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11.5px] font-extrabold">
                <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700">
                  ⭐⭐ 80~89%
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-200 text-amber-900">
                  ⭐⭐⭐ 90%↑
                </span>
                {onClose && (
                  <button
                    type="button"
                    onClick={handleCloseWithAnimation}
                    aria-label="타자 도감 닫기"
                    title="닫기 (Esc)"
                    className="ml-1 w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-sm font-black cursor-pointer transition-colors"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div
              className="flex flex-col gap-2 justify-center"
              onClick={(e) => {
                if (e.target === e.currentTarget) setFlippedStageId(null);
              }}
            >
              {SHELF_GROUPS.map((group) => {
                const groupItems = stageItems.filter(
                  (item) => item.group === group.id,
                );
                return (
                  <div
                    key={group.id}
                    className="flex items-center gap-3 bg-white border-2 border-slate-200 rounded-[18px] px-3 py-2 shadow-[0_3px_0_#e2e8f0]"
                  >
                    <span
                      className={[
                        'w-[92px] shrink-0 text-center py-2 px-1.5 rounded-xl text-xs font-black leading-tight whitespace-pre-line',
                        group.tagClass,
                      ].join(' ')}
                    >
                      {group.label}
                    </span>

                    <div className="grid grid-cols-6 gap-2.5 flex-1">
                      {groupItems.map((item) => {
                        const isFlipped = flippedStageId === item.id;
                        const isHarvested =
                          claimState === 'claimed' ||
                          harvestedStageIds.has(item.id);
                        const effectiveAcc = isHarvested ? 0 : item.acc;
                        const effectiveThreeStars =
                          !isHarvested && item.isThreeStars;
                        const starsLabel = effectiveThreeStars
                          ? '⭐⭐⭐'
                          : effectiveAcc >= 80
                            ? '⭐⭐'
                            : effectiveAcc > 0
                              ? '⭐'
                              : '☆☆☆';
                        const accLabel =
                          effectiveAcc > 0 ? `${effectiveAcc}%` : null;
                        return (
                          <div
                            key={item.id}
                            ref={(el) => {
                              stageTileRefs.current[item.id] = el;
                            }}
                            className={[
                              'h-[68px] group',
                              item.isUnlocked && claimState !== 'forging'
                                ? 'cursor-pointer'
                                : 'opacity-50 cursor-default',
                            ].join(' ')}
                            style={{ perspective: '700px' }}
                            onClick={() => {
                              if (!item.isUnlocked || claimState === 'forging')
                                return;
                              setFlippedStageId((prev) =>
                                prev === item.id ? null : item.id,
                              );
                            }}
                          >
                            <div
                              className={[
                                'relative w-full h-full transition-transform duration-500',
                                item.isUnlocked && !isFlipped
                                  ? 'group-hover:-translate-y-0.5'
                                  : '',
                              ].join(' ')}
                              style={{
                                transformStyle: 'preserve-3d',
                                transform: isFlipped
                                  ? 'rotateY(180deg)'
                                  : 'rotateY(0deg)',
                                transitionTimingFunction:
                                  'cubic-bezier(0.34, 1.35, 0.64, 1)',
                              }}
                            >
                              {/* 앞면 */}
                              <div
                                className={[
                                  'absolute inset-0 rounded-[14px] flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors duration-300',
                                  effectiveThreeStars
                                    ? 'bg-gradient-to-b from-amber-50 to-amber-200 border-2 border-amber-500 shadow-[0_3px_0_#d97706]'
                                    : effectiveAcc > 0
                                      ? 'bg-gradient-to-b from-slate-50 to-slate-200 border-2 border-slate-400 shadow-[0_3px_0_#64748b]'
                                      : 'bg-slate-50 border-2 border-slate-200 shadow-[0_2px_0_#e2e8f0]',
                                ].join(' ')}
                                style={{ backfaceVisibility: 'hidden' }}
                              >
                                <span
                                  className={[
                                    'text-sm font-black leading-none',
                                    effectiveThreeStars
                                      ? 'text-amber-900'
                                      : effectiveAcc > 0
                                        ? 'text-slate-800'
                                        : 'text-slate-400',
                                  ].join(' ')}
                                >
                                  {item.shortLabel}
                                </span>
                                {!item.isUnlocked ? (
                                  <svg
                                    className="w-4 h-4 text-slate-300 mt-0.5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-label="잠김"
                                  >
                                    <rect
                                      x="5"
                                      y="11"
                                      width="14"
                                      height="10"
                                      rx="2"
                                    />
                                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                                  </svg>
                                ) : (
                                  <span
                                    className={[
                                      'text-xs leading-none -tracking-widest',
                                      effectiveAcc === 0 ? 'text-slate-300' : '',
                                    ].join(' ')}
                                  >
                                    {starsLabel}
                                  </span>
                                )}
                                {accLabel && (
                                  <span
                                    className={[
                                      'text-[10.5px] font-extrabold tabular-nums',
                                      effectiveThreeStars
                                        ? 'text-amber-700'
                                        : effectiveAcc > 0
                                          ? 'text-slate-600'
                                          : 'text-slate-400',
                                    ].join(' ')}
                                  >
                                    {accLabel}
                                  </span>
                                )}
                              </div>

                              {/* 뒷면: 라벨 + '연습하기' 버튼 분리 */}
                              <div
                                className="absolute inset-0 rounded-[14px] px-1.5 py-1.5 flex flex-col items-center justify-between bg-gradient-to-b from-[#fffdf4] to-amber-100 border-2 border-amber-500 shadow-[0_3px_0_#d97706]"
                                style={{
                                  backfaceVisibility: 'hidden',
                                  transform: 'rotateY(180deg)',
                                }}
                              >
                                <span className="text-[11px] font-black text-amber-900 leading-tight pt-0.5">
                                  {item.shortLabel}단계
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectStage(item.id);
                                    handleCloseWithAnimation();
                                  }}
                                  className="w-full rounded-[9px] py-1.5 px-1 bg-gradient-to-b from-emerald-400 to-emerald-500 hover:brightness-105 text-white text-[11.5px] font-black shadow-[0_2px_0_#047857] cursor-pointer active:translate-y-0.5"
                                >
                                  연습하기
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end pt-0.5">
              <button
                type="button"
                disabled={claimState === 'forging'}
                onClick={handlePrimaryDashboardAction}
                className={[
                  'py-3 px-7 rounded-[18px] border-2 hover:brightness-105 disabled:opacity-65 disabled:cursor-not-allowed text-white font-black flex items-center justify-center gap-3 cursor-pointer active:translate-y-0.5 transition-all',
                  claimState !== 'claimed' && allThreeStars
                    ? 'border-amber-200 bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 shadow-[0_5px_0_#c2410c,0_12px_24px_rgba(234,88,12,0.35)]'
                    : 'border-emerald-300 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 shadow-[0_5px_0_#047857,0_12px_24px_rgba(16,185,129,0.35)]',
                ].join(' ')}
              >
                <span className="text-base">
                  {claimState === 'forging'
                    ? '왕관 만드는 중…'
                    : claimState === 'claimed'
                      ? `${nextRoundNumber}회차 시작(1단계 →)`
                      : allThreeStars
                        ? '꼬마 타자 마스터 왕관 받기'
                        : twoStarStageIds.length > 0
                          ? hasUnplayedUnlocked
                            ? '빠른 단계부터 도전하기 →'
                            : '별 2개인 단계 재도전 →'
                          : '닫기'}
                </span>
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-white/25 border border-white/40">
                  스페이스바
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getStageById } from '../../constants/curriculum';
import { type FingerId, KEYBOARD_SSOT } from '../../constants/keyboardLayout';
import { getStoryForStage } from '../../constants/stories';
import { buildSessionQueue } from '../../engine/TypingEngine';
import { soundSynth } from '../../utils/soundSynth';
import { HandsGuide } from '../hands/HandsGuide';
import {
  VirtualKeyboard,
  type WaveFingerLabel,
} from '../keyboard/VirtualKeyboard';
import { SyllableQueue } from '../queue/SyllableQueue';
import { type StartGuidePhase } from '../stage/HomeCheckinOverlay';

type RuleMode = 'legacy' | 'proposed';
type ProtoPhase = StartGuidePhase | 'awaitSpace' | 'practice';

const WAVE_ACTIVE_MS = 850;
const WAVE_GAP_MS = 240;
const CONVERGE_REST_MS = 500;

const PRESET_STAGE_IDS = [
  { id: '1', badge: '자모·2손가락', label: '1단계 (ㄹ·ㅎ·ㅓ·ㅗ)' },
  { id: '11', badge: '자모·4손가락', label: '11단계 (ㅂ·ㅈ·ㅋ·ㅌ·ㅣ·ㅔ)' },
  { id: '6', badge: '단어·통합', label: '6단계 (낱말 놀이 1)' },
  { id: '18', badge: '실전·Space/,/.', label: '18단계 (띄어쓰기·쉼표·마침표)' },
  { id: '19', badge: '실전·Shift부호', label: '19단계 (? ! " \' :)' },
  { id: '20', badge: '실전·문장', label: '20단계 (짧은 문장)' },
] as const;

const WAVE_FINGER_ORDER: readonly FingerId[] = [
  'left_index',
  'left_middle',
  'left_ring',
  'left_pinky',
  'right_index',
  'right_middle',
  'right_ring',
  'right_pinky',
];

const FINGER_LABEL_META: Partial<
  Record<FingerId, { text: string; color: string }>
> = {
  left_index: { text: '왼손 검지', color: '#E85D3F' },
  left_middle: { text: '왼손 중지', color: '#C98A00' },
  left_ring: { text: '왼손 약지', color: '#2E9E63' },
  left_pinky: { text: '왼손 새끼', color: '#2B82E0' },
  right_index: { text: '오른손 검지', color: '#E85D3F' },
  right_middle: { text: '오른손 중지', color: '#C98A00' },
  right_ring: { text: '오른손 약지', color: '#2E9E63' },
  right_pinky: { text: '오른손 새끼', color: '#2B82E0' },
};

interface WaveStep {
  fingers: FingerId[];
  keyCodes: string[];
  labelKeyCodes?: string[];
  extraLabels?: readonly WaveFingerLabel[];
  shiftPromotedKeyCodes?: string[];
  labelText: string;
  labelColor: string;
  cardMessage?: string;
  durationMs?: number;
  soundType?: 'finger' | 'shiftHold' | 'shiftCombo';
}

function buildLegacyWaveSteps(allowedCodes: ReadonlySet<string>): WaveStep[] {
  const byFinger = new Map<FingerId, string[]>();
  for (const code of allowedCodes) {
    if (
      code === 'Backspace' ||
      code === 'Enter' ||
      code === 'Space' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      continue;
    }
    const cfg = KEYBOARD_SSOT[code];
    if (!cfg) continue;
    const list = byFinger.get(cfg.finger) ?? [];
    list.push(code);
    byFinger.set(cfg.finger, list);
  }

  const steps: WaveStep[] = [];
  for (const finger of WAVE_FINGER_ORDER) {
    const keyCodes = byFinger.get(finger);
    const meta = FINGER_LABEL_META[finger];
    if (keyCodes && keyCodes.length > 0 && meta) {
      steps.push({
        fingers: [finger],
        keyCodes,
        labelText: meta.text,
        labelColor: meta.color,
      });
    }
  }
  return steps;
}

function buildProposedWaveSteps(
  stageId: string,
  kind: string,
  allowedCodes: ReadonlySet<string>,
): WaveStep[] {
  if (kind === 'integration') {
    if (stageId === '18') {
      return [
        {
          fingers: ['right_middle'],
          keyCodes: ['Comma'],
          labelKeyCodes: ['Comma'],
          labelText: '오른손 중지 ( , 쉼표 )',
          labelColor: '#C98A00',
          durationMs: 850,
          soundType: 'finger',
        },
        {
          fingers: ['right_ring'],
          keyCodes: ['Period'],
          labelKeyCodes: ['Period'],
          labelText: '오른손 약지 ( . 마침표 )',
          labelColor: '#2E9E63',
          durationMs: 850,
          soundType: 'finger',
        },
      ];
    }
    if (stageId === '19') {
      return [
        // 1. Shift 없는 기본 부호 (')
        {
          fingers: ['right_pinky'],
          keyCodes: ['Quote'],
          labelKeyCodes: ['Quote'],
          labelText: "오른손 새끼 ( ' )",
          labelColor: '#2B82E0',
          durationMs: 850,
          soundType: 'finger',
        },
        // 2-1박. 오른손 시프트 누름 -> 즉시 ! 아우라 점등 (Shift의 기능 직관화)
        {
          fingers: ['right_pinky'],
          keyCodes: ['ShiftRight'],
          labelKeyCodes: ['ShiftRight'],
          shiftPromotedKeyCodes: ['Digit1'],
          labelText: '① 오른손 시프트 꾹!',
          labelColor: '#2B82E0',
          cardMessage: '오른손 시프트를 누르면 위쪽 기호(!)가 켜져요!',
          durationMs: 750,
          soundType: 'shiftHold',
        },
        // 2-2박. 시프트 라벨 ① 유지 + 1(!) 라벨 ② 동시 표시 + 2화음 완성음
        {
          fingers: ['right_pinky', 'left_pinky'],
          keyCodes: ['ShiftRight', 'Digit1'],
          labelKeyCodes: ['Digit1'],
          extraLabels: [
            {
              text: '① 오른손 시프트 유지!',
              color: '#2B82E0',
              keyCodes: ['ShiftRight'],
            },
          ],
          shiftPromotedKeyCodes: ['Digit1'],
          labelText: '② 왼손 새끼로 ! 누르기',
          labelColor: '#2B82E0',
          cardMessage: '시프트를 누른 채로 왼손 새끼를 함께 눌러요!',
          durationMs: 1650,
          soundType: 'shiftCombo',
        },
        // 3-1박. 왼손 시프트 누름 -> 즉시 : " ? 아우라 점등
        {
          fingers: ['left_pinky'],
          keyCodes: ['ShiftLeft'],
          labelKeyCodes: ['ShiftLeft'],
          shiftPromotedKeyCodes: ['Semicolon', 'Quote', 'Slash'],
          labelText: '① 왼손 시프트 꾹!',
          labelColor: '#2B82E0',
          cardMessage: '왼손 시프트를 누르면 위쪽 기호(: " ?)가 켜져요!',
          durationMs: 750,
          soundType: 'shiftHold',
        },
        // 3-2박. 시프트 라벨 ① 유지 + : " ? 라벨 ② 동시 표시 + 2화음 완성음
        {
          fingers: ['left_pinky', 'right_pinky'],
          keyCodes: ['ShiftLeft', 'Semicolon', 'Quote', 'Slash'],
          labelKeyCodes: ['Semicolon', 'Quote', 'Slash'],
          extraLabels: [
            {
              text: '① 왼손 시프트 유지!',
              color: '#2B82E0',
              keyCodes: ['ShiftLeft'],
            },
          ],
          shiftPromotedKeyCodes: ['Semicolon', 'Quote', 'Slash'],
          labelText: '② 오른손 새끼로 : " ? 누르기',
          labelColor: '#2B82E0',
          cardMessage: '시프트를 누른 채로 오른손 새끼를 함께 눌러요!',
          durationMs: 1750,
          soundType: 'shiftCombo',
        },
      ];
    }
    return [];
  }

  return buildLegacyWaveSteps(allowedCodes);
}

export function WavePrototypePage() {
  const stageRef = useRef<HTMLDivElement>(null);

  const [stageId, setStageId] = useState<string>('19');
  const [ruleMode, setRuleMode] = useState<RuleMode>('proposed');
  const [isMuted, setIsMuted] = useState(() => soundSynth.isMuted());

  const [phase, setPhase] = useState<ProtoPhase>('checkin');
  const [waveStepIndex, setWaveStepIndex] = useState(-1);
  const [isWaveGap, setIsWaveGap] = useState(false);

  const stage = useMemo(() => getStageById(stageId), [stageId]);
  const story = useMemo(() => getStoryForStage(stage.id), [stage.id]);
  const allowedKeyCodes = useMemo(
    () => new Set(stage.allowedKeyCodes),
    [stage.allowedKeyCodes],
  );
  const previewQueue = useMemo(
    () =>
      buildSessionQueue(stage.syllablePool, {
        sets: stage.sets,
        rng: () => 0.25,
      }),
    [stage.syllablePool, stage.sets],
  );

  const activeSteps = useMemo(
    () =>
      ruleMode === 'legacy'
        ? buildLegacyWaveSteps(allowedKeyCodes)
        : buildProposedWaveSteps(stage.id, stage.kind, allowedKeyCodes),
    [ruleMode, stage.id, stage.kind, allowedKeyCodes],
  );

  // 18, 19단계는 안내 후 스페이스 바를 눌러 본 연습으로 진입
  const requiresSpaceConfirmAfterGuide =
    ruleMode === 'proposed' && (stage.id === '18' || stage.id === '19');

  const resetToCheckin = useCallback(() => {
    setWaveStepIndex(-1);
    setIsWaveGap(false);
    setPhase('checkin');
    stageRef.current?.focus();
  }, []);

  useEffect(() => {
    resetToCheckin();
  }, [stageId, ruleMode, resetToCheckin]);

  const playStepSound = useCallback((step: WaveStep | undefined) => {
    if (!step) return;
    if (step.soundType === 'shiftHold') {
      soundSynth.playShiftHold();
    } else if (step.soundType === 'shiftCombo') {
      soundSynth.playShiftCombo();
    } else {
      soundSynth.playFingerNote(step.fingers[0]);
    }
  }, []);

  useEffect(() => {
    if (phase !== 'wave' && phase !== 'converge') return;

    if (activeSteps.length === 0) {
      setPhase('practice');
      soundSynth.playPracticeStart();
      return;
    }

    if (phase === 'wave') {
      if (waveStepIndex < 0) {
        setWaveStepIndex(0);
        setIsWaveGap(false);
        playStepSound(activeSteps[0]);
        return;
      }

      const step = activeSteps[waveStepIndex];
      const nextStep = activeSteps[waveStepIndex + 1];
      if (!isWaveGap) {
        const activeDur = step?.durationMs ?? WAVE_ACTIVE_MS;
        const timer = window.setTimeout(() => {
          if (waveStepIndex + 1 >= activeSteps.length) {
            if (requiresSpaceConfirmAfterGuide) {
              setPhase('awaitSpace');
              setWaveStepIndex(-1);
              setIsWaveGap(false);
              if (stage.id === '18') {
                soundSynth.playFingerNote('right_thumb');
              }
            } else {
              setPhase('converge');
              setWaveStepIndex(-1);
              setIsWaveGap(false);
            }
          } else if (nextStep?.soundType === 'shiftCombo') {
            // 1박(Shift 꾹) -> 2박(Shift 유지 + 문자키 추가)은 끊김 없이 바로 이어짐
            const nextIdx = waveStepIndex + 1;
            setWaveStepIndex(nextIdx);
            setIsWaveGap(false);
            playStepSound(activeSteps[nextIdx]);
          } else {
            setIsWaveGap(true);
          }
        }, activeDur);
        return () => window.clearTimeout(timer);
      }

      const gapTimer = window.setTimeout(() => {
        const nextIdx = waveStepIndex + 1;
        setWaveStepIndex(nextIdx);
        setIsWaveGap(false);
        playStepSound(activeSteps[nextIdx]);
      }, WAVE_GAP_MS);
      return () => window.clearTimeout(gapTimer);
    }

    if (phase === 'converge') {
      const convergeTimer = window.setTimeout(() => {
        setPhase('practice');
        soundSynth.playPracticeStart();
      }, CONVERGE_REST_MS);
      return () => window.clearTimeout(convergeTimer);
    }
  }, [
    phase,
    waveStepIndex,
    isWaveGap,
    activeSteps,
    requiresSpaceConfirmAfterGuide,
    playStepSound,
    stage.id,
  ]);

  const handleSpaceAction = useCallback(() => {
    if (phase === 'checkin') {
      soundSynth.playCheckinConfirm();
      if (activeSteps.length === 0) {
        setPhase('practice');
        soundSynth.playPracticeStart();
      } else {
        setPhase('wave');
      }
      return;
    }

    if (phase === 'awaitSpace') {
      setPhase('practice');
      soundSynth.playPracticeStart();
    }
  }, [phase, activeSteps.length]);

  const isCheckin = phase === 'checkin';
  const isAwaitSpace = phase === 'awaitSpace';
  const isWaveVisible = phase === 'wave' && !isWaveGap && waveStepIndex >= 0;
  const activeStep = isWaveVisible ? activeSteps[waveStepIndex] : undefined;

  const firstTarget = previewQueue[0];
  const firstTargetCode = firstTarget?.keyCodes[0];
  const firstTargetFinger = firstTargetCode
    ? KEYBOARD_SSOT[firstTargetCode]?.finger
    : undefined;

  const highlightKeyCodes = isCheckin
    ? ['Space']
    : activeStep
      ? activeStep.keyCodes
      : isAwaitSpace
        ? ['Space']
        : undefined;

  const shiftPromotedKeyCodes = activeStep
    ? activeStep.shiftPromotedKeyCodes ?? []
    : [];

  return (
    <main className="min-h-dvh w-full bg-slate-100 flex flex-col items-center justify-center p-3 gap-3">
      {/* 상단 프로토타입 컨트롤 패널 */}
      <section className="w-full max-w-[1376px] rounded-2xl bg-white border border-slate-200 shadow-sm p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 text-xs font-extrabold">
              🧪 Phase A-1 프로토타입 v2
            </span>
            <h1 className="text-sm sm:text-base font-extrabold text-slate-800">
              스테이지 유형별 웨이브 & 18·19단계 안내 개선 확인 (기존 타이밍 850/240/500ms)
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                soundSynth.setMuted(next);
                setIsMuted(next);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {isMuted ? '🔇 음소거' : '🔊 사운드 켜짐'}
            </button>
            <a
              href="?"
              className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-xs font-bold text-amber-900"
            >
              ← 본 앱으로 돌아가기
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 스테이지 유형 프리셋 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1">
              스테이지:
            </span>
            {PRESET_STAGE_IDS.map((item) => {
              const active = stageId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStageId(item.id)}
                  className={[
                    'px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5',
                    active
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'px-1.5 py-0.5 rounded text-[10px]',
                      active
                        ? 'bg-sky-500 text-white'
                        : 'bg-slate-200 text-slate-600',
                    ].join(' ')}
                  >
                    {item.badge}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'legacy', label: '기존 방식' },
                  { id: 'proposed', label: '개선안 (유형별 분기 + !/? 승격)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRuleMode(opt.id)}
                  className={[
                    'px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer',
                    ruleMode === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-700',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetToCheckin}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              ↺ 체크인부터 다시
            </button>
          </div>
        </div>
      </section>

      {/* 하단 실제 스테이지 미리보기 (1376 x 768 비율) */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.code === 'Space') {
            e.preventDefault();
            if (e.repeat) return;
            handleSpaceAction();
          }
        }}
        onClick={() => stageRef.current?.focus()}
        style={{
          width: 'min(100%, 1180px)',
        }}
        className="relative aspect-[1376/768] flex flex-col rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
      >
        <header className="relative z-30 flex items-center justify-between px-5 py-2.5 bg-white/90 border-b border-slate-200/80 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              {stage.title}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              상태:{' '}
              {phase === 'checkin'
                ? '1. 홈 체크인 (Space 눌러 시작)'
                : phase === 'wave'
                  ? `2. 손가락 안내 (${waveStepIndex + 1}/${activeSteps.length})`
                  : phase === 'awaitSpace'
                    ? '3. 안내 확인 완료 · Space 대기'
                    : phase === 'converge'
                      ? '3. 전환 휴지기'
                      : '4. 본 연습 진입 완료!'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSpaceAction}
            disabled={phase !== 'checkin' && phase !== 'awaitSpace'}
            className="px-2.5 py-1 rounded-lg bg-amber-400 disabled:bg-slate-200 disabled:text-slate-400 text-slate-900 font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            Space 누르기
          </button>
        </header>

        <div className="relative flex-1 flex flex-col items-center justify-evenly py-2 px-6">
          <div className="relative z-20 flex items-center justify-center">
            {phase !== 'practice' ? (
              <div
                className={[
                  'flex items-center gap-4 px-5 py-3.5 rounded-3xl bg-white/95 border-2 border-amber-300 shadow-xl max-w-2xl transition-all duration-300',
                  phase === 'converge'
                    ? 'opacity-0 scale-95'
                    : 'opacity-100 scale-100',
                ].join(' ')}
              >
                <img
                  src={story.panels[0].image}
                  alt={story.panels[0].caption}
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-100 shadow-xs shrink-0"
                />
                <div className="text-left space-y-2">
                  <p className="text-xs font-bold text-amber-600">
                    “{story.panels[0].caption}”
                  </p>
                  {isCheckin ? (
                    <>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
                        먼저 볼록한 점{' '}
                        <kbd className="px-1.5 py-0.5 rounded border border-[#E85D3F] bg-[#FF9B85]/70">
                          ㄹ
                        </kbd>{' '}
                        <kbd className="px-1.5 py-0.5 rounded border border-[#E85D3F] bg-[#FF9B85]/70">
                          ㅓ
                        </kbd>{' '}
                        에 검지를 올려볼까요?
                      </h2>
                      <p className="text-xs text-slate-600">
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                          스페이스 바
                        </span>
                        를 누르면{' '}
                        {activeSteps.length === 0
                          ? '바로 연습이 시작돼요!'
                          : '손가락 안내가 시작돼요!'}
                      </p>
                    </>
                  ) : isAwaitSpace ? (
                    stage.id === '18' ? (
                      <>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug flex flex-wrap items-center gap-1.5">
                          <span>문제에</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-xl bg-amber-50 border border-amber-300 text-base font-extrabold text-slate-800">
                            파란
                            <span className="mx-1 px-1.5 rounded bg-sky-50 text-sky-400 font-extrabold">
                              ␣
                            </span>
                            하늘
                          </span>
                          <span>처럼 빈칸이 나오면 스페이스 바를 눌러요!</span>
                        </h2>
                        <p className="text-xs text-slate-600">
                          양손{' '}
                          <span className="font-bold text-amber-800">엄지</span>
                          로{' '}
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                            스페이스 바
                          </span>
                          를 눌러 띄어쓰기 연습을 시작해요!
                        </p>
                      </>
                    ) : (
                      <>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
                          시프트와 문장부호(? ! &quot; &apos; :) 위치를 확인했어요!
                        </h2>
                        <p className="text-xs text-slate-600">
                          준비가 되었으면{' '}
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                            스페이스 바
                          </span>
                          를 눌러 연습을 시작해요!
                        </p>
                      </>
                    )
                  ) : (
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
                      {activeStep?.cardMessage ??
                        (activeStep?.labelText
                          ? `이번엔 ${activeStep.labelText} 위치를 확인해요!`
                          : '좋아요! 이번에 연습할 손가락을 살펴보세요~')}
                    </h2>
                  )}
                </div>
              </div>
            ) : (
              <SyllableQueue
                queue={previewQueue}
                currentSyllableIndex={0}
                currentStrokeIndex={0}
                morphingDisplayChar=""
                isErrorState={false}
                isSessionCompleted={false}
                setMode={stage.sets.setMode ?? 'syllable'}
              />
            )}
          </div>

          <div className="relative z-20 flex justify-center">
            <VirtualKeyboard
              targetKeyCode={phase === 'practice' ? firstTargetCode : undefined}
              highlightKeyCodes={highlightKeyCodes}
              shiftPromotedKeyCodes={shiftPromotedKeyCodes}
              highlightHomeBumps={isCheckin}
              waveFingerLabels={
                activeStep
                  ? [
                      ...(activeStep.extraLabels ?? []),
                      {
                        text: activeStep.labelText,
                        color: activeStep.labelColor,
                        keyCodes: activeStep.labelKeyCodes ?? activeStep.keyCodes,
                      },
                    ]
                  : isAwaitSpace && stage.id === '18'
                    ? [
                        {
                          text: '엄지 ( ␣ 띄어쓰기 )',
                          color: '#C27442',
                          keyCodes: ['Space'],
                        },
                      ]
                    : undefined
              }
              preparedKeyCodes={
                phase === 'practice'
                  ? firstTarget?.keyCodes ?? []
                  : activeSteps.flatMap((s) => s.keyCodes)
              }
              allowedKeyCodes={allowedKeyCodes}
            />
          </div>
        </div>

        <div className="absolute inset-0 z-10 pointer-events-none">
          <HandsGuide
            activeFinger={
              phase === 'practice' ? firstTargetFinger : undefined
            }
            highlightFingers={
              isCheckin
                ? ['left_index', 'right_index']
                : activeStep
                  ? activeStep.fingers
                  : isAwaitSpace && stage.id === '18'
                    ? ['left_thumb', 'right_thumb']
                    : undefined
            }
            preparedFingers={
              phase === 'practice' && firstTargetFinger
                ? [firstTargetFinger]
                : isAwaitSpace
                  ? []
                  : activeSteps.flatMap((s) => s.fingers)
            }
          />
        </div>
      </div>
    </main>
  );
}

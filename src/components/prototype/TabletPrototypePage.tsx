import { useMemo, useState } from 'react';
import { HandsGuide } from '../hands/HandsGuide';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { SyllableQueue } from '../queue/SyllableQueue';
import { CapsLockBanner } from '../stage/CapsLockBanner';
import { HomeCheckinOverlay } from '../stage/HomeCheckinOverlay';
import { StatsBar } from '../stage/StatsBar';
import { getStageById } from '../../constants/curriculum';
import { getStoryForStage } from '../../constants/stories';
import { buildSessionQueue } from '../../engine/TypingEngine';

type LayoutMode = 'current' | 'optionA' | 'optionA2' | 'optionB';
type SceneMode = 'practice' | 'checkin' | 'waveShift';

const MODE_META: Record<
  LayoutMode,
  {
    label: string;
    badge: string;
    summary: string;
    gapDesc: string;
    textScale: string;
    kbHeight: string;
  }
> = {
  current: {
    label: '현행 (Current)',
    badge: '세로 밀집',
    summary:
      '외곽 스테이지만 1008×563으로 줄고 키보드는 고정 높이(~300px)를 유지해 큐와 키보드 사이 여백이 약 12px로 좁아집니다.',
    gapDesc: '~12px (좁음)',
    textScale: '100% (불균형)',
    kbHeight: '~304px',
  },
  optionA: {
    label: '방안 A: 16:9 scale()',
    badge: '73.25% 축소',
    summary:
      '1376×768 원본 캔버스를 그대로 그린 뒤 0.7325배로 축소합니다. 정렬은 완벽하지만 위아래·좌우 빈 여백 때문에 전체가 작아집니다.',
    gapDesc: '~42px (원본 비례)',
    textScale: '73.25% (전체 축소)',
    kbHeight: '223px (원본 비례)',
  },
  optionA2: {
    label: '방안 A-2: 여백 활용 90%',
    badge: '추천 · 90% 확대',
    summary:
      '외곽 카드가 4:3(1008×752) 공간을 가득 채우고 StatsBar는 100% 고정, 핵심 영역만 좌우 빈 여백을 제외한 1120×660 기준으로 0.90배 스케일합니다.',
    gapDesc: '~52px (원본 비례)',
    textScale: '헤더 100% / 본문 90%',
    kbHeight: '274px (원본 비례)',
  },
  optionB: {
    label: '방안 B: CSS 반응형',
    badge: '본문 가독성 우선',
    summary:
      '큐·안내 텍스트는 100% 크기로 유지하고, 가상 키보드 높이·패딩만 컴팩트하게 줄여 세로 여유를 확보합니다.',
    gapDesc: '~48px (여유 확보)',
    textScale: '100% (본문 선명)',
    kbHeight: '~238px (컴팩트)',
  },
};

export function TabletPrototypePage() {
  const [mode, setMode] = useState<LayoutMode>('optionA2');
  const [scene, setScene] = useState<SceneMode>('practice');

  const stage6 = getStageById('6');
  const stage19 = getStageById('19');
  const activeStage = scene === 'waveShift' ? stage19 : stage6;
  const story = getStoryForStage(activeStage.id);

  const sampleQueue = useMemo(
    () => buildSessionQueue(stage6.syllablePool, { sets: stage6.sets }),
    [stage6],
  );
  const meta = MODE_META[mode];

  // 1024x768 뷰포트에서 p-2(16px) 제외 시 가용 너비 1008px -> 1008 / 1376 = 0.732558
  const scaleFactor = 1008 / 1376;
  // 방안 A-2: 외곽 1008x752, 헤더(52px) 제외 1008x700 안에 핵심 영역(1120x660) 맞춤 -> 0.90
  const scaleFactorA2 = Math.min(1008 / 1120, 700 / 660, 1);

  const renderStatsBar = () => (
    <div className="relative z-30 shrink-0">
      <StatsBar
        currentStageId={activeStage.id}
        stageTitle={activeStage.title}
        unlockedStageIds={new Set(['1', '2', '3', '4', '5', '6', '19'])}
        clearedStageIds={new Set(['1', '2', '3', '4', '5'])}
        bestAccuracyByStage={{ '1': 96, '2': 94, '3': 92 }}
        acornCount={12}
        pouchBounceKey={0}
        studentName="다람쥐"
        queue={sampleQueue}
        currentIndex={1}
        totalCount={sampleQueue.length}
        isSessionCompleted={false}
        isMuted={false}
        onSelectStage={() => {}}
        onOpenProfiles={() => {}}
        onToggleMute={() => {}}
        onRestart={() => {}}
      />
    </div>
  );

  const renderCoreContent = (isCompactB: boolean) => (
    <>
      <div
        className={`relative z-30 w-full shrink-0 flex items-center justify-center pointer-events-none ${
          isCompactB ? 'h-6' : 'h-9'
        }`}
      >
        <div className="absolute top-0 inset-x-0 flex flex-col items-center gap-1">
          <CapsLockBanner visible={false} />
        </div>
      </div>

      <div className="relative z-20 flex items-center justify-center">
        {scene === 'practice' ? (
          <SyllableQueue
            queue={sampleQueue}
            currentSyllableIndex={1}
            currentStrokeIndex={1}
            morphingDisplayChar="다"
            errorJamo={undefined}
            isErrorState={false}
            isSessionCompleted={false}
            setMode={stage6.sets.setMode ?? 'word'}
          />
        ) : (
          <HomeCheckinOverlay
            visible={true}
            storyPanel={story.panels[0]}
            phase={scene === 'waveShift' ? 'wave' : 'checkin'}
            stageId={activeStage.id}
            cardMessage={
              scene === 'waveShift'
                ? '② 시프트를 누른 채 왼손 새끼로 1(!)을 눌러요!'
                : undefined
            }
            hasWaveSteps={scene === 'waveShift'}
          />
        )}
      </div>

      <div
        className={`relative z-20 flex items-center justify-center ${
          isCompactB ? 'q4-compact-kb' : ''
        }`}
      >
        <VirtualKeyboard
          targetKeyCode={
            scene === 'waveShift'
              ? 'Digit1'
              : scene === 'checkin'
                ? undefined
                : 'KeyK'
          }
          highlightKeyCodes={
            scene === 'checkin'
              ? ['KeyF', 'KeyJ']
              : scene === 'waveShift'
                ? ['ShiftRight', 'Digit1']
                : undefined
          }
          preparedKeyCodes={scene === 'practice' ? ['KeyE', 'KeyK'] : undefined}
          targetNeedsShift={scene === 'waveShift'}
          shiftPromotedKeyCodes={scene === 'waveShift' ? ['Digit1'] : undefined}
          targetShiftSide={scene === 'waveShift' ? 'right' : undefined}
          highlightHomeBumps={scene === 'checkin'}
          waveFingerLabels={
            scene === 'waveShift'
              ? [
                  {
                    text: '① 오른손 시프트 누른 채',
                    color: '#2B82E0',
                    keyCodes: ['ShiftRight'],
                  },
                  {
                    text: '② 왼손 새끼 · 1(!)',
                    color: '#2B82E0',
                    keyCodes: ['Digit1'],
                  },
                ]
              : undefined
          }
        />
      </div>
    </>
  );

  const renderHands = () => (
    <HandsGuide
      activeFinger={
        scene === 'waveShift'
          ? 'left_pinky'
          : scene === 'practice'
            ? 'right_middle'
            : undefined
      }
      highlightFingers={
        scene === 'checkin'
          ? ['left_index', 'right_index']
          : scene === 'waveShift'
            ? ['right_pinky', 'left_pinky']
            : undefined
      }
      preparedFingers={
        scene === 'practice' ? ['left_middle', 'right_middle'] : undefined
      }
    />
  );

  const renderStageInner = (isCompactB: boolean) => (
    <>
      {renderStatsBar()}
      <div
        className={`relative flex-1 flex flex-col items-center justify-evenly px-6 ${
          isCompactB ? 'py-0.5' : 'py-1.5'
        }`}
      >
        {renderCoreContent(isCompactB)}
      </div>
      <div className="absolute inset-0 z-10 pointer-events-none">
        {renderHands()}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 flex flex-col items-center gap-4">
      {mode === 'optionB' && (
        <style>{`
          .q4-compact-kb > div {
            padding: 8px 10px !important;
            gap: 4px !important;
          }
          .q4-compact-kb > div > div {
            gap: 4px !important;
          }
          .q4-compact-kb [data-keycode] {
            height: 36px !important;
            font-size: 12px !important;
          }
          .q4-compact-kb [data-keycode="Space"] {
            height: 34px !important;
          }
        `}</style>
      )}

      {/* 상단 컨트롤 바 */}
      <header className="w-full max-w-[1040px] rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col gap-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                Q4 프로토타입
              </span>
              <h1 className="text-base font-bold text-white">
                태블릿 가로 (1024×768) 세로 여백 비교
              </h1>
            </div>
            <p className="text-xs text-slate-300 mt-1">{meta.summary}</p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/70 p-1 rounded-xl border border-slate-700">
            {(['current', 'optionA', 'optionA2', 'optionB'] as const).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMode(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    mode === key
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {MODE_META[key].label}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-700/70 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-semibold">장면 전환:</span>
            {(
              [
                ['practice', '단어 연습 (6단계)'],
                ['checkin', '홈 체크인'],
                ['waveShift', '2박 Shift 웨이브 (19단계)'],
              ] as const
            ).map(([id, title]) => (
              <button
                key={id}
                type="button"
                onClick={() => setScene(id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  scene === id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {title}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-slate-300">
            <span>
              큐↔키보드 여백:{' '}
              <strong className="text-amber-300">{meta.gapDesc}</strong>
            </span>
            <span>
              키보드 높이:{' '}
              <strong className="text-sky-300">{meta.kbHeight}</strong>
            </span>
            <span>
              텍스트 배율:{' '}
              <strong className="text-emerald-300">{meta.textScale}</strong>
            </span>
          </div>
        </div>
      </header>

      {/* 1024x768 태블릿 가로 시뮬레이션 프레임 */}
      <div className="relative rounded-2xl border-4 border-slate-700 bg-amber-50/40 shadow-2xl overflow-hidden flex items-center justify-center w-[1024px] h-[768px] shrink-0">
        <span className="absolute top-2 right-3 z-50 px-2 py-0.5 rounded bg-slate-900/75 text-[11px] font-mono text-slate-200 pointer-events-none">
          1024 × 768 Viewport ({meta.badge})
        </span>

        {mode === 'optionA' ? (
          <div
            style={{
              width: 1376,
              height: 768,
              transform: `scale(${scaleFactor})`,
              transformOrigin: 'center center',
            }}
            className="relative shrink-0 flex flex-col rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden"
          >
            {renderStageInner(false)}
          </div>
        ) : mode === 'optionA2' ? (
          <div
            style={{ width: 1008, height: 752 }}
            className="relative flex flex-col rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden"
          >
            {renderStatsBar()}
            <div className="relative flex-1 flex items-center justify-center overflow-hidden">
              <div
                style={{
                  width: 1120,
                  height: 660,
                  transform: `scale(${scaleFactorA2})`,
                  transformOrigin: 'center center',
                }}
                className="relative shrink-0 flex flex-col items-center justify-evenly py-1.5"
              >
                {renderCoreContent(false)}
                {/* 좌우 여백(각 128px)과 상단 헤더(52px)를 보정해 손 SVG를 핵심 1120x660 캔버스에 정렬 */}
                <div
                  style={{
                    width: 1376,
                    height: 768,
                    left: -128,
                    top: -64,
                  }}
                  className="absolute z-10 pointer-events-none"
                >
                  {renderHands()}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{ width: 1008 }}
            className="relative aspect-[1376/768] flex flex-col rounded-3xl bg-gradient-to-b from-sky-50/60 via-white to-amber-50/50 border border-slate-200 shadow-xl overflow-hidden"
          >
            {renderStageInner(mode === 'optionB')}
          </div>
        )}
      </div>
    </div>
  );
}

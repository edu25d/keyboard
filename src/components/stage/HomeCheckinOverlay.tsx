import { type StoryPanel } from '../../constants/stories';

export type StartGuidePhase = 'checkin' | 'wave' | 'awaitSpace' | 'converge';

export interface HomeCheckinOverlayProps {
  visible: boolean;
  storyPanel?: StoryPanel;
  phase?: StartGuidePhase;
  stageId?: string;
  cardMessage?: string;
  hasWaveSteps?: boolean;
}

function InlineHomeKeyCap({ jamo }: { jamo: string }) {
  return (
    <kbd className="relative inline-flex flex-col items-center justify-center w-8 h-8 mx-0.5 align-middle rounded-lg border-2 border-[#E85D3F] bg-[#FF9B85]/80 font-sans font-bold text-lg leading-none shadow-xs">
      <span className="-mt-0.5 text-slate-800/45">{jamo}</span>
      <span
        aria-hidden="true"
        className="absolute bottom-0.5 w-4 h-1 rounded-full bg-rose-500/60 blur-[3px] animate-pulse"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0.5 w-3.5 h-0.5 rounded-full bg-slate-800"
      />
    </kbd>
  );
}

export function HomeCheckinOverlay({
  visible,
  storyPanel,
  phase = 'checkin',
  stageId,
  cardMessage,
  hasWaveSteps = true,
}: HomeCheckinOverlayProps) {
  if (!visible) return null;

  const isConverging = phase === 'converge';

  return (
    <div
      role="dialog"
      aria-label="ㄹ과 ㅓ 홈 포지션 체크인"
      className={[
        'z-30 flex justify-center pointer-events-auto transition-all duration-300',
        isConverging ? 'opacity-0 scale-95' : 'opacity-100 scale-100',
      ].join(' ')}
    >
      <div className="flex items-center gap-4 px-5 py-3.5 rounded-3xl bg-white/95 border-2 border-amber-300 shadow-xl max-w-2xl">
        {storyPanel && (
          <img
            src={storyPanel.image}
            alt={storyPanel.caption}
            className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-100 shadow-xs shrink-0"
          />
        )}
        <div className="text-left space-y-2.5">
          <p className="text-xs font-bold text-amber-600">
            {storyPanel ? `“${storyPanel.caption}”` : '준비 자세를 먼저 잡아봅시다'}
          </p>
          {phase === 'checkin' ? (
            <>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
                먼저 볼록한 점 <InlineHomeKeyCap jamo="ㄹ" />{' '}
                <InlineHomeKeyCap jamo="ㅓ" /> 에 검지 손가락을 올려볼까요?
              </h2>
              <p className="text-xs text-slate-600">
                손을 올린 뒤{' '}
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                  스페이스 바
                </span>
                를 누르면{' '}
                {hasWaveSteps
                  ? '손가락 안내가 시작돼요!'
                  : '바로 연습이 시작돼요!'}
              </p>
            </>
          ) : phase === 'awaitSpace' ? (
            stageId === '18' ? (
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
                  양손 <span className="font-bold text-amber-800">엄지</span>로{' '}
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
              {cardMessage ?? '좋아요! 이번에 연습할 손가락을 살펴보세요~'}
            </h2>
          )}
        </div>
      </div>
    </div>
  );
}

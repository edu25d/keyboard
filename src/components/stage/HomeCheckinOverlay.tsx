import { type FingerId } from '../../constants/keyboardLayout';
import { type StoryPanel } from '../../constants/stories';

export type StartGuidePhase = 'checkin' | 'wave' | 'converge';

const FINGER_DISPLAY: Record<
  FingerId,
  { label: string; color: string }
> = {
  left_index: { label: '왼손 검지', color: '#E85D3F' },
  left_middle: { label: '왼손 중지', color: '#C98A00' },
  left_ring: { label: '왼손 약지', color: '#2E9E63' },
  left_pinky: { label: '왼손 새끼', color: '#2B82E0' },
  left_thumb: { label: '왼손 엄지', color: '#C27442' },
  right_index: { label: '오른손 검지', color: '#E85D3F' },
  right_middle: { label: '오른손 중지', color: '#C98A00' },
  right_ring: { label: '오른손 약지', color: '#2E9E63' },
  right_pinky: { label: '오른손 새끼', color: '#2B82E0' },
  right_thumb: { label: '오른손 엄지', color: '#C27442' },
};

export interface HomeCheckinOverlayProps {
  visible: boolean;
  storyPanel?: StoryPanel;
  phase?: StartGuidePhase;
  waveFingers?: readonly FingerId[];
  activeWaveFinger?: FingerId;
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
  waveFingers = [],
  activeWaveFinger,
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
        <div className="text-left space-y-1.5">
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
                를 누르면 손가락 안내가 시작돼요!
              </p>
            </>
          ) : (
            <>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
                좋아요! 오늘 연습할 손가락을 살펴볼까요?
              </h2>
              {waveFingers.length > 0 && (
                <p className="text-xs sm:text-sm leading-relaxed">
                  {waveFingers.map((finger, idx) => {
                    const meta = FINGER_DISPLAY[finger];
                    const isCurrent = activeWaveFinger === finger;
                    return (
                      <span key={finger}>
                        {idx > 0 && (
                          <span className="mx-1.5 text-slate-300">·</span>
                        )}
                        <span
                          className={[
                            'transition-colors duration-150',
                            isCurrent ? 'font-extrabold' : 'font-medium text-slate-400',
                          ].join(' ')}
                          style={isCurrent ? { color: meta.color } : undefined}
                        >
                          {meta.label}
                        </span>
                      </span>
                    );
                  })}
                </p>
              )}
              <p className="text-xs font-bold text-sky-700">
                손을 올려둔 채로 소리와 자판 위치를 따라가 보세요…
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

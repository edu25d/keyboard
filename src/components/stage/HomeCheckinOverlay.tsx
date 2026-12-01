import { type StoryPanel } from '../../constants/stories';

export interface HomeCheckinOverlayProps {
  visible: boolean;
  storyPanel?: StoryPanel;
  isWavePlaying?: boolean;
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
  isWavePlaying = false,
}: HomeCheckinOverlayProps) {
  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="ㄹ과 ㅓ 홈 포지션 체크인"
      className="z-30 flex justify-center pointer-events-auto"
    >
      <div className="flex items-center gap-4 px-5 py-3.5 rounded-3xl bg-white/95 border-2 border-amber-300 shadow-xl max-w-xl">
        {storyPanel && (
          <img
            src={storyPanel.image}
            alt={storyPanel.caption}
            className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-100 shadow-xs shrink-0"
          />
        )}
        <div className="text-center space-y-1.5">
          <p className="text-xs font-bold text-amber-600">
            {storyPanel ? `“${storyPanel.caption}”` : '준비 자세를 먼저 잡아봅시다'}
          </p>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
            볼록한 점 <InlineHomeKeyCap jamo="ㄹ" /> <InlineHomeKeyCap jamo="ㅓ" /> 에
            검지 손가락을 올려볼까요?
          </h2>
          {isWavePlaying ? (
            <p className="text-xs font-bold text-sky-700">
              이번 단계에서 쓸 손가락과 자판 위치를 살펴보세요…
            </p>
          ) : (
            <p className="text-xs text-slate-600">
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                스페이스 바
              </span>
              를 누르면 바로 연습이 시작돼요!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

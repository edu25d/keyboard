export interface HomeCheckinOverlayProps {
  visible: boolean;
  remainingSec: number;
  onStartNow: () => void;
}

export function HomeCheckinOverlay({
  visible,
  remainingSec,
  onStartNow,
}: HomeCheckinOverlayProps) {
  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="F와 J 홈 포지션 체크인"
      className="absolute inset-x-0 top-[14%] z-30 flex justify-center pointer-events-auto"
    >
      <div className="px-6 py-4 rounded-3xl bg-white/95 border-2 border-amber-300 shadow-xl text-center max-w-md space-y-2">
        <p className="text-xs font-bold text-amber-600">
          준비 운동 ({remainingSec}초 뒤 자동 시작)
        </p>
        <h2 className="text-lg font-extrabold text-slate-800">
          키보드의 볼록한 점(F, J)에 양손 검지를 올려볼까요?
        </h2>
        <p className="text-xs text-slate-500">
          스페이스바를 누르면 바로 연습이 시작돼요!
        </p>
        <button
          type="button"
          onClick={onStartNow}
          className="mt-1 px-4 py-1.5 rounded-full bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold transition-colors cursor-pointer"
        >
          바로 시작하기 (Space)
        </button>
      </div>
    </div>
  );
}

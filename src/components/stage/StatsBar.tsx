export interface StatsBarProps {
  stageTitle: string;
  studentName: string;
  currentIndex: number;
  totalCount: number;
  accuracy: number;
  streak: number;
  isMuted: boolean;
  onOpenProfiles: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
}

export function StatsBar({
  stageTitle,
  studentName,
  currentIndex,
  totalCount,
  accuracy,
  streak,
  isMuted,
  onOpenProfiles,
  onToggleMute,
  onRestart,
}: StatsBarProps) {
  const completedCount = Math.min(currentIndex, totalCount);
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <header className="flex items-center justify-between gap-4 px-5 py-2.5 bg-white/90 backdrop-blur-sm border-b border-slate-200/80 select-none">
      {/* 좌측: 단계 이름 */}
      <div className="flex items-center gap-2.5">
        <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
          꼬마 타자
        </span>
        <h1 className="text-sm sm:text-base font-bold text-slate-800">
          {stageTitle}
        </h1>
      </div>

      {/* 중앙: 세션 진행 바 */}
      <div className="flex items-center gap-2.5 flex-1 max-w-xs">
        <div
          className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden"
          role="progressbar"
          aria-valuenow={completedCount}
          aria-valuemin={0}
          aria-valuemax={totalCount}
        >
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-xs font-bold text-slate-600 tabular-nums">
          {completedCount}/{totalCount}
        </span>
      </div>

      {/* 우측: 학생 프로필, 정확도, 연속 정답, 사운드/재시작 */}
      <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
        <button
          type="button"
          onClick={onOpenProfiles}
          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors cursor-pointer"
        >
          👤 {studentName}
        </button>
        <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 tabular-nums">
          정확도 {accuracy}%
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 tabular-nums">
          연속 {streak}타
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
        >
          {isMuted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
        >
          다시하기
        </button>
      </div>
    </header>
  );
}

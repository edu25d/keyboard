import { type MutableRefObject } from 'react';
import { type StoryPanel } from '../../../constants/stories';
import { AcornIcon } from '../../common/AcornIcon';
import { type EventPhase } from './stage20Constants';

export interface Stage20CelebrateCardProps {
  storyPanel?: StoryPanel;
  accuracy: number;
  streakMax: number;
  rewardTotal: number;
  acornRefs: MutableRefObject<(HTMLSpanElement | null)[]>;
  needsNamePrompt?: boolean;
  onSubmitStudentName?: (name: string) => void;
  promptName: string;
  onPromptNameChange: (value: string) => void;
  phase: EventPhase;
  onOpenDashboard: () => void;
}

export function Stage20CelebrateCard({
  storyPanel,
  accuracy,
  streakMax,
  rewardTotal,
  acornRefs,
  needsNamePrompt,
  onSubmitStudentName,
  promptName,
  onPromptNameChange,
  phase,
  onOpenDashboard,
}: Stage20CelebrateCardProps) {
  return (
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

        <div className="text-[22px] tracking-widest leading-none">⭐⭐⭐</div>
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

      {rewardTotal > 0 && (
        <div className="w-full px-3.5 py-2 rounded-2xl bg-white/90 border-2 border-amber-200 flex items-center justify-between text-[12.5px] font-extrabold text-amber-900">
          <span>20단계 완료 보상</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: rewardTotal }).map((_, i) => (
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
            onPromptNameChange('');
          }}
          className="w-full px-3 py-1.5 rounded-2xl bg-sky-50 border border-sky-200 flex gap-2"
        >
          <input
            type="text"
            value={promptName}
            onChange={(e) => onPromptNameChange(e.target.value)}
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
        onClick={onOpenDashboard}
        className="w-full py-2.5 px-6 rounded-[18px] border-2 border-emerald-300 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 hover:brightness-105 disabled:opacity-60 text-white font-black shadow-[0_5px_0_#047857,0_12px_24px_rgba(16,185,129,0.35)] flex items-center justify-center gap-3 cursor-pointer active:translate-y-0.5 transition-all"
      >
        <span className="text-[15px]">
          {phase === 'harvesting' ? '도토리 모으는 중…' : '도감 열기 →'}
        </span>
        <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-white/25 border border-white/40">
          스페이스 바
        </span>
      </button>
    </div>
  );
}

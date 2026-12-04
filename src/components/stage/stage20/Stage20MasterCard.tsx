import { type RefObject } from 'react';
import royalCrownImg from '../../../assets/themes/royal_crown.webp';

export interface Stage20MasterCardProps {
  forgeBurstKey: number;
  rankTitle: string;
  displayCrowns: number;
  crownTargetRef: RefObject<HTMLDivElement | null>;
  allThreeStars: boolean;
  claimState: 'idle' | 'forging' | 'claimed';
  praiseMessage: string;
  gaugeLabel: string;
  visibleThreeStarCount: number;
  gaugePct: number;
}

export function Stage20MasterCard({
  forgeBurstKey,
  rankTitle,
  displayCrowns,
  crownTargetRef,
  allThreeStars,
  claimState,
  praiseMessage,
  gaugeLabel,
  visibleThreeStarCount,
  gaugePct,
}: Stage20MasterCardProps) {
  return (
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
            forgeBurstKey > 0 ? 'animate-rank-flip-up' : 'animate-rank-pop',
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
                {allThreeStars ? '✨ 왕관 제련 준비!' : '🔒 첫 왕관 도전 중'}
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
                  const ml = i === 0 ? 0 : arr.length <= 3 ? -38 : -42;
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
  );
}

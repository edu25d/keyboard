import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from 'react';
import {
  STAGE_HIT_CALLOUTS,
  STAGE_THEMES,
  type StageThemeId,
} from '../../constants/stageThemes';
import { ClubBeatStageCanvas } from './backdrop/ClubBeatStageCanvas';
import { CyberHyperdriveCanvas } from './backdrop/CyberHyperdriveCanvas';

interface ParticleItem {
  id: number;
  symbol: string;
  color: string;
  tx: number;
  ty: number;
  rot: number;
  size: number;
}

interface CalloutItem {
  id: number;
  text: string;
  color: string;
}

export interface StageBackdropProps {
  stageThemeId: StageThemeId;
  strokeKey: number;
  completeKey: number;
}

export function StageBackdrop({
  stageThemeId,
  strokeKey,
  completeKey,
}: StageBackdropProps) {
  const theme = STAGE_THEMES[stageThemeId] ?? STAGE_THEMES.default;
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [callouts, setCallouts] = useState<CalloutItem[]>([]);

  // 글자 완성 시 파티클 + "좋아! / 잘했어! / 그렇지!" 플로팅 문구
  useEffect(() => {
    if (completeKey <= 0 || stageThemeId === 'default') return;

    const batchId = Date.now() + completeKey;
    const newParticles: ParticleItem[] = Array.from({ length: 9 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.45;
      const dist = 54 + Math.random() * 48;
      return {
        id: batchId * 100 + i,
        symbol: theme.particleSymbols[i % theme.particleSymbols.length],
        color: theme.particleColors[i % theme.particleColors.length],
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 10,
        rot: Math.round(Math.random() * 160 - 80),
        size: 13 + (i % 3) * 2,
      };
    });

    const calloutText =
      STAGE_HIT_CALLOUTS[(completeKey - 1) % STAGE_HIT_CALLOUTS.length];
    const newCallout: CalloutItem = {
      id: batchId,
      text: calloutText,
      color: theme.particleColors[0],
    };

    setParticles((prev) => [...prev.slice(-18), ...newParticles]);
    setCallouts((prev) => [...prev.slice(-3), newCallout]);

    const t = window.setTimeout(() => {
      setParticles((prev) =>
        prev.filter((p) => !newParticles.some((np) => np.id === p.id)),
      );
      setCallouts((prev) => prev.filter((c) => c.id !== newCallout.id));
    }, 800);

    return () => window.clearTimeout(t);
  }, [completeKey, stageThemeId, theme]);

  const bgStyle = useMemo<CSSProperties>(() => {
    if (stageThemeId === 'cozy') {
      return {
        background:
          'radial-gradient(circle at 50% 0%, rgba(254, 243, 199, 0.88) 0%, rgba(254, 243, 199, 0) 60%), linear-gradient(180deg, #fbf7ef 0%, #f4ebd9 100%)',
      };
    }
    if (stageThemeId === 'cyber') {
      return {
        background: '#070b18',
      };
    }
    if (stageThemeId === 'lofi') {
      return {
        background: '#0c061c',
      };
    }
    return {};
  }, [stageThemeId]);

  if (stageThemeId === 'default') {
    return null;
  }

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden z-0 transition-all duration-300"
      style={bgStyle}
      aria-hidden="true"
    >
      {/* 1. 코지 서재 & 한지 책상 */}
      {stageThemeId === 'cozy' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(rgba(180, 148, 108, 0.16) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          />
          <div
            className="absolute bottom-0 inset-x-0 h-4 border-t-2 border-[#e7d3b7]"
            style={{
              background: 'linear-gradient(180deg, #d6b892 0%, #b89164 100%)',
              boxShadow: '0 -4px 12px rgba(120, 82, 40, 0.12)',
            }}
          />
        </>
      )}

      {/* 2. 네온 사이버: 타자 리액티브 하이퍼드라이브 */}
      {stageThemeId === 'cyber' && (
        <>
          <CyberHyperdriveCanvas
            strokeKey={strokeKey}
            completeKey={completeKey}
          />
          {/* 문제 카드 뒤 중앙 어둠 보호막 (시인성 확보) */}
          <div
            className="absolute left-1/2 top-[24%] -translate-x-1/2 -translate-y-1/2 w-96 h-48 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse, rgba(7, 11, 24, 0.85) 20%, rgba(7, 11, 24, 0) 75%)',
            }}
          />
          <div
            className="absolute bottom-0 inset-x-0 h-1"
            style={{
              background:
                'linear-gradient(90deg, transparent, #22d3ee, #ec4899, #22d3ee, transparent)',
              boxShadow: '0 0 16px #22d3ee',
            }}
          />
        </>
      )}

      {/* 3. 클럽 비트: 미러볼 스캐터 + 스테레오 리듬 팬 + 관객 응원봉 파동 웨이브 */}
      {stageThemeId === 'lofi' && (
        <ClubBeatStageCanvas
          strokeKey={strokeKey}
          completeKey={completeKey}
        />
      )}

      {/* 완성 시 파티클 & 타격 효과 문구 (문제 카드 중앙 위치) */}
      <div className="absolute left-1/2 top-[24%] -translate-x-1/2 -translate-y-1/2">
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-stage-particle absolute font-extrabold select-none"
            style={
              {
                color: p.color,
                fontSize: `${p.size}px`,
                '--tx': `${p.tx}px`,
                '--ty': `${p.ty}px`,
                '--rot': `${p.rot}deg`,
              } as CSSProperties
            }
          >
            {p.symbol}
          </span>
        ))}
        {callouts.map((c) => (
          <span
            key={c.id}
            className="animate-stage-callout absolute -top-10 left-0 whitespace-nowrap font-black text-base drop-shadow-sm select-none"
            style={{ color: c.color }}
          >
            {c.text}
          </span>
        ))}
      </div>
    </div>
  );
}

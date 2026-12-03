import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  STAGE_HIT_CALLOUTS,
  STAGE_THEMES,
  type StageThemeId,
} from '../../constants/stageThemes';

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

interface WarpStar {
  x: number;
  y: number;
  px: number;
  py: number;
  z: number;
  hue: string;
}

function resetWarpStar(s: Partial<WarpStar>): WarpStar {
  const angle = Math.random() * Math.PI * 2;
  const dist = 14 + Math.random() * 85;
  s.x = Math.cos(angle) * dist;
  s.y = Math.sin(angle) * dist;
  s.px = s.x;
  s.py = s.y;
  s.z = 0.25 + Math.random() * 1.75;
  s.hue =
    Math.random() > 0.78
      ? '#EC4899'
      : Math.random() > 0.35
        ? '#22D3EE'
        : '#FFFFFF';
  return s as WarpStar;
}

function CyberHyperdriveCanvas({
  strokeKey,
  completeKey,
}: {
  strokeKey: number;
  completeKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boostRef = useRef(0);
  const lastBoostAtRef = useRef(0);

  useEffect(() => {
    if (strokeKey > 0) {
      boostRef.current = Math.min(2.4, boostRef.current + 0.9);
      lastBoostAtRef.current = performance.now();
    }
  }, [strokeKey]);

  useEffect(() => {
    if (completeKey > 0) {
      boostRef.current = Math.min(2.8, boostRef.current + 0.252);
      lastBoostAtRef.current = performance.now();
    }
  }, [completeKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const stars: WarpStar[] = Array.from({ length: 150 }, () =>
      resetWarpStar({}),
    );

    let rafId = 0;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.24; // 문제 카드 중앙 뒤 소실점

      const boost = boostRef.current;
      ctx.fillStyle =
        boost > 0.4 ? 'rgba(7, 11, 24, 0.26)' : 'rgba(7, 11, 24, 0.38)';
      ctx.fillRect(0, 0, w, h);

      const speed = 0.35 + boost * 0.84;
      if (performance.now() - lastBoostAtRef.current >= 500) {
        boostRef.current *= 0.9755;
      }

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.px = s.x;
        s.py = s.y;
        const factor = 1 + 0.042 * speed * s.z;
        s.x *= factor;
        s.y *= factor;

        const sx = cx + s.x;
        const sy = cy + s.y;
        const psx = cx + s.px;
        const psy = cy + s.py;

        if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) {
          resetWarpStar(s);
          continue;
        }

        const distFromCenter = Math.hypot(s.x, s.y);
        const alpha = Math.min(0.95, Math.max(0.08, (distFromCenter - 40) / 180));
        ctx.strokeStyle = s.hue;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = boost > 0.5 ? 2.3 : 1.3 + s.z * 0.45;
        ctx.beginPath();
        ctx.moveTo(psx, psy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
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
  const [eqHeights, setEqHeights] = useState<number[]>(() =>
    Array.from({ length: 28 }, (_, i) => 10 + ((i * 7) % 16)),
  );
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [callouts, setCallouts] = useState<CalloutItem[]>([]);

  // 타자 1타마다 Lo-Fi 이퀄라이저 반응
  useEffect(() => {
    if (strokeKey <= 0 || stageThemeId !== 'lofi') return;

    setEqHeights(
      Array.from({ length: 28 }, () => Math.round(10 + Math.random() * 44)),
    );
  }, [strokeKey, stageThemeId]);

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
        background:
          'linear-gradient(180deg, #1f1638 0%, #3b1d52 58%, #2a183b 100%)',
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

      {/* 3. Lo-Fi 야경 & 이퀄라이저 */}
      {stageThemeId === 'lofi' && (
        <>
          <div
            className="absolute -top-28 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(244, 114, 182, 0.26) 0%, transparent 70%)',
            }}
          />
          <div className="absolute bottom-2 left-[14%] right-[14%] h-14 flex items-end justify-between gap-1 opacity-45">
            {eqHeights.map((h, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t transition-[height] duration-150 ease-out"
                style={{
                  height: `${h}px`,
                  background: 'linear-gradient(180deg, #f472b6, #a78bfa)',
                }}
              />
            ))}
          </div>
        </>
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

import { useEffect, useRef } from 'react';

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

export function CyberHyperdriveCanvas({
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

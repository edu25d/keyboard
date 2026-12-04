import { useEffect, useRef } from 'react';
import clubStageBgImg from '../../../assets/themes/club-stage-bg.webp';

function createSmokePuff(rgbaInner: string, rgbaMid: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    const rg = g.createRadialGradient(128, 128, 10, 128, 128, 126);
    rg.addColorStop(0, rgbaInner);
    rg.addColorStop(0.45, rgbaMid);
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 256, 256);
  }
  return c;
}

export function ClubBeatStageCanvas({
  strokeKey,
  completeKey,
}: {
  strokeKey: number;
  completeKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const stateRef = useRef({
    energy: 0,
    leftEnergy: 0,
    rightEnergy: 0,
    flash: 0,
    wavePulse: 0,
    stereoToggle: false,
  });

  useEffect(() => {
    if (strokeKey <= 0) return;
    const s = stateRef.current;
    s.energy = Math.min(1.3, s.energy + 0.55);
    s.stereoToggle = !s.stereoToggle;
    if (s.stereoToggle) {
      s.leftEnergy = Math.min(1.2, s.leftEnergy + 0.7);
    } else {
      s.rightEnergy = Math.min(1.2, s.rightEnergy + 0.7);
    }
    const img = imgRef.current;
    if (img) {
      img.style.transform = 'scale(1.0025)';
      img.style.filter = 'brightness(1.03) saturate(1.03)';
      const t = window.setTimeout(() => {
        if (imgRef.current) {
          imgRef.current.style.transform = 'scale(1)';
          imgRef.current.style.filter = 'none';
        }
      }, 90);
      return () => window.clearTimeout(t);
    }
  }, [strokeKey]);

  useEffect(() => {
    if (completeKey <= 0) return;
    const s = stateRef.current;
    s.energy = Math.min(1.3, s.energy + 0.95);
    s.leftEnergy = Math.min(1.3, s.leftEnergy + 0.9);
    s.rightEnergy = Math.min(1.3, s.rightEnergy + 0.9);
    s.flash = 1.0;
    s.wavePulse = 1.0;
    const img = imgRef.current;
    if (img) {
      img.style.transform = 'scale(1.006)';
      img.style.filter = 'brightness(1.07) saturate(1.07)';
      const t = window.setTimeout(() => {
        if (imgRef.current) {
          imgRef.current.style.transform = 'scale(1)';
          imgRef.current.style.filter = 'none';
        }
      }, 130);
      return () => window.clearTimeout(t);
    }
  }, [completeKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = rect.width;
        H = rect.height;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const puffPink = createSmokePuff('rgba(244, 114, 182, 0.20)', 'rgba(168, 85, 247, 0.08)');
    const puffCyan = createSmokePuff('rgba(56, 189, 248, 0.16)', 'rgba(139, 92, 246, 0.06)');

    const smokeClouds = Array.from({ length: 12 }, (_, i) => ({
      x: (i / 12) * 1.2 - 0.1,
      y: 0.50 + (i % 3) * 0.11,
      scale: 0.9 + Math.random() * 0.85,
      speed: 0.013 + Math.random() * 0.014,
      phase: Math.random() * Math.PI * 2,
      sprite: i % 2 === 0 ? puffPink : puffCyan,
    }));

    const mirrorSpots = Array.from({ length: 56 }, (_, i) => ({
      lat: 0.08 + (i / 56) * 0.72,
      lonOffset: (i * 1.61803) % (Math.PI * 2),
      speed: 0.22 + (i % 4) * 0.04,
      size: 2.2 + (i % 3) * 1.6,
      hue: i % 3 === 0 ? '#f472b6' : i % 3 === 1 ? '#38bdf8' : '#c084fc',
      twinklePhase: i * 0.85,
    }));

    const crowdSticks = Array.from({ length: 30 }, (_, i) => ({
      u: 0.04 + (i / 29) * 0.92,
      v: 0.916 + (i % 3) * 0.022,
      color: i % 2 === 0 ? '#38bdf8' : '#f472b6',
      rgb: i % 2 === 0 ? '56, 189, 248' : '244, 114, 182',
      phase: i * 0.55,
      tilt: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 3) * 0.08),
    }));

    const drawSoftFixtureGlow = (x: number, y: number, rgb: string, inten: number) => {
      const r = 16 + inten * 12;
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
      g.addColorStop(0, `rgba(255, 255, 255, ${0.42 + inten * 0.35})`);
      g.addColorStop(0.28, `rgba(${rgb}, ${0.45 + inten * 0.3})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawVolumetricLaser = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      rgb: string,
      inten: number,
      opacity = 0.88,
    ) => {
      ctx.save();
      ctx.lineCap = 'round';

      const outerGrad = ctx.createLinearGradient(x0, y0, x1, y1);
      outerGrad.addColorStop(0, `rgba(${rgb}, ${(0.22 + inten * 0.16) * opacity})`);
      outerGrad.addColorStop(0.45, `rgba(${rgb}, ${(0.11 + inten * 0.10) * opacity})`);
      outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.strokeStyle = outerGrad;
      ctx.lineWidth = 10 + inten * 6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      const midGrad = ctx.createLinearGradient(x0, y0, x1, y1);
      midGrad.addColorStop(0, `rgba(${rgb}, ${(0.62 + inten * 0.25) * opacity})`);
      midGrad.addColorStop(0.55, `rgba(${rgb}, ${(0.34 + inten * 0.18) * opacity})`);
      midGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.strokeStyle = midGrad;
      ctx.lineWidth = 2.0 + inten * 1.0;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      const coreGrad = ctx.createLinearGradient(x0, y0, x1, y1);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.55 + inten * 0.25) * opacity})`);
      coreGrad.addColorStop(0.35, `rgba(255, 255, 255, ${(0.22 + inten * 0.15) * opacity})`);
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.restore();
    };

    let lastTime = performance.now();
    let time = 0;
    let rafId = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;
      time += dt;

      const s = stateRef.current;
      s.energy *= Math.pow(0.045, dt);
      s.leftEnergy *= Math.pow(0.045, dt);
      s.rightEnergy *= Math.pow(0.045, dt);
      s.flash *= Math.pow(0.025, dt);
      s.wavePulse = Math.max(0, s.wavePulse - dt * 1.6);

      const inten = s.energy * 0.72 + s.flash * 0.95;
      const lInt = s.leftEnergy * 0.8 + s.flash * 1.0;
      const rInt = s.rightEnergy * 0.8 + s.flash * 1.0;

      ctx.clearRect(0, 0, W, H);

      // 1. Drifting stage smoke
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < smokeClouds.length; i++) {
        const c = smokeClouds[i];
        const px = (((c.x + time * c.speed) % 1.3) - 0.15) * W;
        const py = (c.y + Math.sin(time * 0.8 + c.phase) * 0.02) * H;
        const r = Math.min(W, H) * 0.3 * c.scale;
        ctx.globalAlpha = 0.36 + inten * 0.24;
        ctx.drawImage(c.sprite, px - r, py - r * 0.65, r * 2, r * 1.3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Compute exact object-cover + object-bottom image rect (1376x768)
      // Anchoring to the bottom preserves 100% of the crowd on wide laptop screens
      const imgAspect = 1376 / 768;
      const viewAspect = W / Math.max(1, H);
      const imgW = viewAspect > imgAspect ? W : H * imgAspect;
      const imgH = viewAspect > imgAspect ? W / imgAspect : H;
      const imgX = (W - imgW) * 0.5;
      const imgY = H - imgH;

      // 2. Overhead circular truss LED chase
      const tCx = imgX + imgW * 0.5;
      const tCy = imgY + imgH * 0.135;
      const tRx = imgW * 0.255;
      const tRy = imgH * 0.115;
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2;
        const bx = tCx + Math.cos(ang) * tRx;
        const by = tCy + Math.sin(ang) * tRy;
        const chase = Math.sin(ang * 3 - time * 5.8) * 0.5 + 0.5;
        const alpha = (0.14 + chase * 0.55) * (0.65 + inten * 0.45);
        const r = 6 + chase * 6 + inten * 4;
        const rgb = i % 2 === 0 ? '244, 114, 182' : '56, 189, 248';
        const g = ctx.createRadialGradient(bx, by, 0.5, bx, by, r);
        g.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.9, alpha)})`);
        g.addColorStop(0.4, `rgba(${rgb}, ${Math.min(0.8, alpha * 0.75)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Stereo rhythm harmonic laser fans (2 fixtures per side, 130% larger & faster sweep)
      const flOuterX = imgX + imgW * 0.1221;
      const flOuterY = imgY + imgH * 0.8047;
      const flInnerX = imgX + imgW * 0.1504;
      const flInnerY = imgY + imgH * 0.7969;

      const frInnerX = imgX + imgW * 0.8474;
      const frInnerY = imgY + imgH * 0.7995;
      const frOuterX = imgX + imgW * 0.8779;
      const frOuterY = imgY + imgH * 0.8034;

      const outerFan = Math.sin(time * 1.65) * 0.2;
      const innerFan = Math.cos(time * 1.38) * 0.19;

      for (let i = -1; i <= 1; i++) {
        const spreadL = i * (W * 0.056 + s.leftEnergy * 20);
        const spreadR = i * (W * 0.056 + s.rightEnergy * 20);
        // Outer spotlight pair (Cyan left, Magenta right)
        drawVolumetricLaser(
          flOuterX,
          flOuterY,
          W * 0.36 + spreadL + outerFan * 140,
          -20,
          '56, 189, 248',
          lInt,
          0.86,
        );
        drawVolumetricLaser(
          frOuterX,
          frOuterY,
          W * 0.64 - spreadR - outerFan * 140,
          -20,
          '244, 114, 182',
          rInt,
          0.86,
        );
        // Inner spotlight pair (Violet left, Cyan right, counter-sweeping)
        drawVolumetricLaser(
          flInnerX,
          flInnerY,
          W * 0.50 + spreadL * 0.85 - innerFan * 130,
          -20,
          '192, 132, 252',
          lInt * 0.88,
          0.72,
        );
        drawVolumetricLaser(
          frInnerX,
          frInnerY,
          W * 0.50 - spreadR * 0.85 + innerFan * 130,
          -20,
          '56, 189, 248',
          rInt * 0.88,
          0.72,
        );
      }
      drawSoftFixtureGlow(flOuterX, flOuterY, '56, 189, 248', lInt);
      drawSoftFixtureGlow(flInnerX, flInnerY, '244, 114, 182', lInt * 0.85);
      drawSoftFixtureGlow(frInnerX, frInnerY, '56, 189, 248', rInt * 0.85);
      drawSoftFixtureGlow(frOuterX, frOuterY, '244, 114, 182', rInt);

      // 4. Mirrorball scatter reflections across the stage
      for (let i = 0; i < mirrorSpots.length; i++) {
        const sp = mirrorSpots[i];
        const angle = (time * sp.speed + sp.lonOffset) % (Math.PI * 2);
        const facing = Math.sin(angle);
        if (facing < -0.1) continue;
        const px = (0.5 + 0.53 * Math.cos(angle)) * W;
        const py = sp.lat * H + Math.sin(angle * 2) * 12;
        const stretch = 0.7 + Math.abs(Math.cos(angle)) * 0.75;
        const twinkle =
          0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 4.2 + sp.twinklePhase));
        const alpha = Math.min(
          0.72,
          (0.16 + inten * 0.42) * twinkle * Math.max(0.15, facing),
        );
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.cos(angle) * 0.35);
        ctx.fillStyle = sp.hue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.ellipse(0, 0, sp.size * stretch, sp.size * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 5. Crowd glowstick wave (locked to image crowd band below stage-edge v=0.8906)
      const crowdMinY = imgY + imgH * 0.902;
      for (let i = 0; i < crowdSticks.length; i++) {
        const c = crowdSticks[i];
        const distCenter = Math.abs(c.u - 0.5) * 2;
        const waveBoost =
          Math.max(0, 1 - Math.abs(distCenter - (1 - s.wavePulse))) * 0.95;
        const sway = Math.sin(time * 4.8 + c.phase);
        const cx = imgX + c.u * imgW + sway * 3.5;
        const rawCy =
          imgY + c.v * imgH - Math.abs(sway) * (3 + inten * 5.5 + waveBoost * 7);
        const cy = Math.max(crowdMinY, rawCy);
        if (cy > H + 16) continue;

        const r = 14 + inten * 10 + waveBoost * 12;
        const g = ctx.createRadialGradient(cx, cy - 7, 1, cx, cy - 7, r);
        g.addColorStop(
          0,
          `rgba(${c.rgb}, ${0.48 + inten * 0.35 + waveBoost * 0.35})`,
        );
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy - 7, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(c.tilt + sway * 0.26);
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.78 + inten * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -14);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.72 + inten * 0.28;
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.lineTo(0, -13);
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <img
        ref={imgRef}
        src={clubStageBgImg}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-bottom origin-bottom pointer-events-none transition-[transform,filter] duration-150 ease-out"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      {/* 중앙 문제 카드 시인성 보호용 대비 터널 */}
      <div
        className="absolute left-1/2 top-[24%] -translate-x-1/2 -translate-y-1/2 w-[460px] h-[220px] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse, rgba(10, 5, 24, 0.5) 15%, rgba(10, 5, 24, 0) 74%)',
        }}
      />
    </>
  );
}

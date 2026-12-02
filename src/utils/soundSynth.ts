/**
 * 저지연 Web Audio API 신디사이저 (TECH_SPEC v1.2)
 * 단일 AudioContext 싱글톤을 유지하며 오실레이터 순수 파형으로 4종 효과음을 합성합니다.
 */

export interface SoundPlayer {
  playHit(): void;
  playComplete(): void;
  playMiss(): void;
  playStamp(): void;
}

class WebAudioSoundSynth implements SoundPlayer {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  /** 테스트 또는 리소스 정리 시 싱글톤 컨텍스트 초기화 */
  public resetForTest(): void {
    this.ctx = null;
    this.muted = false;
  }

  /** 정타음: 짧은 우드블록 틱 소리 (440Hz -> 180Hz, 30ms 트라이앵글 파형) */
  public playHit(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.03);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** 음절 완성음: 경쾌한 2화음 비프 (C5 523Hz -> G5 784Hz) */
  public playComplete(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 523.25, 'sine', now, 0.09, 0.16);
    this.scheduleTone(ctx, 783.99, 'sine', now + 0.07, 0.14, 0.18);
  }

  /** 오타음: 부드러운 저주파 단음 버저 (140Hz Soft Square, 아동 심리 안정용) */
  public playMiss(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 140, 'square', now, 0.11, 0.07);
  }

  /** 도장 완성음: 묵직한 베이스 팝 (120Hz -> 60Hz, 80ms) */
  public playStamp(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** 별점 팝인음: 1·2·3번째 별마다 음정이 올라가는 맑은 차임 */
  public playStar(starIndex: number): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    const freq = notes[Math.min(Math.max(0, starIndex - 1), notes.length - 1)];
    const now = ctx.currentTime;
    this.scheduleTone(ctx, freq, 'sine', now, 0.18, 0.18);
    this.scheduleTone(ctx, freq * 1.5, 'triangle', now + 0.02, 0.12, 0.07);
  }

  /** 도토리 도장/획득음: 통통 튀는 상승 팝 */
  public playAcornPop(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** 도토리 주머니 수확음: 맑고 경쾌한 방울 소리 */
  public playPouchCollect(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 659.25, 'sine', now, 0.08, 0.15);
    this.scheduleTone(ctx, 1046.5, 'sine', now + 0.045, 0.13, 0.16);
  }

  /** 홈 체크인 확인음: 따뜻한 2음 차임 (C5 -> E5) */
  public playCheckinConfirm(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 523.25, 'sine', now, 0.14, 0.14);
    this.scheduleTone(ctx, 659.25, 'sine', now + 0.08, 0.22, 0.16);
  }

  /** Shift 1박 준비음: 시프트를 꾹 누르는 느낌의 부드러운 저음 (G4) */
  public playShiftHold(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 392.0, 'triangle', now, 0.28, 0.13);
  }

  /** Shift 2박 조합음: 시프트를 잡은 채 글자키를 얹는 상승 2화음 (C5 -> G5) */
  public playShiftCombo(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.scheduleTone(ctx, 523.25, 'sine', now, 0.2, 0.15);
    this.scheduleTone(ctx, 783.99, 'sine', now + 0.06, 0.28, 0.18);
  }

  /** 손가락 웨이브 단음: 왼손(도·레·미·파) / 오른손(솔·라·시·도) 마림바 톤 */
  public playFingerNote(finger: string): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const freqMap: Record<string, number> = {
      left_thumb: 1046.5,
      right_thumb: 1046.5,
      left_index: 523.25,
      left_middle: 587.33,
      left_ring: 659.25,
      left_pinky: 698.46,
      right_index: 783.99,
      right_middle: 880.0,
      right_ring: 987.77,
      right_pinky: 1046.5,
    };
    const freq = freqMap[finger] ?? 523.25;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, freq, 'sine', now, 0.34, 0.16);
    this.scheduleTone(ctx, freq * 2, 'triangle', now, 0.1, 0.035);
  }

  /** 본 연습 시작음: 마림바 아르페지오 (C5 -> E5 -> G5) */
  public playPracticeStart(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      this.scheduleTone(ctx, freq, 'sine', t, 0.28, 0.14);
      this.scheduleTone(ctx, freq * 2, 'triangle', t, 0.08, 0.03);
    });
  }

  /** 스테이지 실패음: 카툰 트롬본 4음 반음계 하강 (D4 -> C#4 -> C4 -> B3 벤드) */
  public playFailTrombone(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);
    filter.connect(ctx.destination);

    const notes: Array<{ f: number; t: number; d: number; bend?: number }> = [
      { f: 293.66, t: 0.0, d: 0.22 },
      { f: 277.18, t: 0.24, d: 0.22 },
      { f: 261.63, t: 0.48, d: 0.22 },
      { f: 246.94, t: 0.72, d: 0.48, bend: 222.0 },
    ];

    for (const n of notes) {
      const st = now + n.t;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f, st);
      if (n.bend !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(n.bend, st + n.d);
      }
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, st + n.d);
      osc.connect(g);
      g.connect(filter);
      osc.start(st);
      osc.stop(st + n.d + 0.02);
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const soundSynth = new WebAudioSoundSynth();

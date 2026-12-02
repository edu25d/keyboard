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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { soundSynth } from './soundSynth';

function createMockAudioContext() {
  const createOscillator = vi.fn(() => ({
    type: 'sine' as OscillatorType,
    frequency: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  }));

  const createGain = vi.fn(() => ({
    gain: {
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  }));

  return {
    currentTime: 0,
    state: 'running' as AudioContextState,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    createOscillator,
    createGain,
  };
}

describe('soundSynth', () => {
  beforeEach(() => {
    soundSynth.resetForTest();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not throw when window/AudioContext is unavailable', () => {
    expect(() => soundSynth.playHit()).not.toThrow();
    expect(() => soundSynth.playComplete()).not.toThrow();
    expect(() => soundSynth.playMiss()).not.toThrow();
    expect(() => soundSynth.playStamp()).not.toThrow();
  });

  it('reuses a single AudioContext singleton and plays all 4 sound effects', () => {
    const mockCtx = createMockAudioContext();
    const AudioContextMock = vi.fn(() => mockCtx);
    vi.stubGlobal('window', { AudioContext: AudioContextMock });

    soundSynth.playHit();
    soundSynth.playComplete();
    soundSynth.playMiss();
    soundSynth.playStamp();

    expect(AudioContextMock).toHaveBeenCalledTimes(1);
    // hit(1) + complete(2) + miss(1) + stamp(1) = 5 oscillators
    expect(mockCtx.createOscillator).toHaveBeenCalledTimes(5);
    expect(mockCtx.createGain).toHaveBeenCalledTimes(5);
  });

  it('respects muted state', () => {
    const mockCtx = createMockAudioContext();
    const AudioContextMock = vi.fn(() => mockCtx);
    vi.stubGlobal('window', { AudioContext: AudioContextMock });

    soundSynth.setMuted(true);
    expect(soundSynth.isMuted()).toBe(true);

    soundSynth.playHit();
    soundSynth.playComplete();
    soundSynth.playMiss();
    soundSynth.playStamp();

    expect(AudioContextMock).not.toHaveBeenCalled();
  });
});

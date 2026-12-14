import type { Rating } from '../types/deck';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.05,
  delaySec = 0,
  freqEnd?: number,
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freqEnd),
      now + durationSec,
    );
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

function resolveGainScale(muted: boolean, volume: number): number {
  if (muted) return 0;
  const clamped = Math.min(1, Math.max(0, volume));
  return clamped;
}

export function playFlipSound(muted: boolean, volume = 0.85): void {
  const scale = resolveGainScale(muted, volume);
  if (scale <= 0) return;
  try {
    playTone(320, 0.08, 'triangle', 0.16 * scale, 0, 440);
  } catch {
    // ignore audio errors
  }
}

export function playRatingSound(
  rating: Rating,
  muted: boolean,
  volume = 0.85,
): void {
  const scale = resolveGainScale(muted, volume);
  if (scale <= 0) return;
  try {
    if (rating === 1) {
      // Soft low double-tap for Again
      playTone(210, 0.09, 'triangle', 0.18 * scale, 0, 175);
      playTone(170, 0.11, 'triangle', 0.14 * scale, 0.08, 145);
    } else if (rating === 2) {
      // Neutral mid tone for Hard
      playTone(330, 0.1, 'sine', 0.18 * scale, 0, 350);
    } else if (rating === 3) {
      // Crisp ascending two-note chime for Good
      playTone(440, 0.11, 'sine', 0.18 * scale, 0);
      playTone(554.37, 0.15, 'sine', 0.21 * scale, 0.06);
    } else {
      // Bright harmonic triad for Easy
      playTone(523.25, 0.1, 'sine', 0.16 * scale, 0);
      playTone(659.25, 0.12, 'sine', 0.18 * scale, 0.05);
      playTone(783.99, 0.18, 'sine', 0.22 * scale, 0.1);
    }
  } catch {
    // ignore audio errors
  }
}

export function playStreakSound(muted: boolean, volume = 0.85): void {
  const scale = resolveGainScale(muted, volume);
  if (scale <= 0) return;
  try {
    playTone(880, 0.18, 'sine', 0.16 * scale, 0.14);
  } catch {
    // ignore
  }
}

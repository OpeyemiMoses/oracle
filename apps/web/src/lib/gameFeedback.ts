/**
 * Procedural Web Audio API sound effects + mobile haptic feedback for ORACLE Arcade games.
 * Zero external audio files required; gracefully no-ops when muted or unavailable.
 */

let sharedCtx: AudioContext | null = null;
let muted = false;

export function isGameAudioMuted(): boolean {
  return muted;
}

export function setGameAudioMuted(next: boolean): void {
  muted = next;
}

function getAudioContext(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function triggerHaptic(pattern: number | number[] = 14): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported browsers
    }
  }
}

function tone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak = 0.14,
  delaySec = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playHop(): void {
  tone(320, 620, 0.09, "triangle", 0.14);
  triggerHaptic(10);
}

export function playScore(): void {
  tone(587.33, 880, 0.09, "sine", 0.15, 0);
  tone(880, 1174.66, 0.12, "sine", 0.12, 0.06);
  triggerHaptic([12, 20, 14]);
}

export function playCrash(): void {
  tone(190, 58, 0.24, "sawtooth", 0.16);
  triggerHaptic([30, 25, 40]);
}

export function playSwipe(side: "YES" | "NO"): void {
  if (side === "YES") {
    tone(420, 760, 0.11, "triangle", 0.15);
    tone(760, 987.77, 0.1, "sine", 0.1, 0.06);
  } else {
    tone(440, 240, 0.12, "triangle", 0.14);
  }
  triggerHaptic(16);
}

export function playTick(): void {
  tone(780, 520, 0.032, "square", 0.06);
  triggerHaptic(6);
}

export function playWin(): void {
  tone(523.25, 523.25, 0.09, "triangle", 0.15, 0);
  tone(659.25, 659.25, 0.09, "triangle", 0.15, 0.07);
  tone(783.99, 1046.5, 0.18, "sine", 0.16, 0.14);
  triggerHaptic([18, 25, 18, 25, 32]);
}

export function playComboPulse(): void {
  tone(520, 740, 0.07, "sine", 0.1);
  triggerHaptic(8);
}

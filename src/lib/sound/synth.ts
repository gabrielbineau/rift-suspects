/**
 * Short UI sounds, synthesised with the Web Audio API (no audio file, no
 * third-party asset). Browser only.
 *
 * Secret alerts (Double-face switch, Droid order) never play a sound: a
 * microphone in the voice chat could give the role away. They only vibrate.
 */

export type SoundCue =
  "phase" | "reveal" | "points" | "tick" | "end" | "victory";

interface Note {
  /** Frequency in Hz. */
  freq: number;
  /** Start, in seconds after the cue. */
  at: number;
  /** Length in seconds. */
  length: number;
  type?: OscillatorType;
  volume?: number;
}

const CUES: Record<SoundCue, Note[]> = {
  phase: [
    { freq: 659, at: 0, length: 0.14 },
    { freq: 988, at: 0.1, length: 0.22 },
  ],
  reveal: [
    { freq: 392, at: 0, length: 0.1, type: "triangle" },
    { freq: 523, at: 0.07, length: 0.1, type: "triangle" },
    { freq: 784, at: 0.14, length: 0.25, type: "triangle" },
  ],
  points: [{ freq: 880, at: 0, length: 0.08, type: "square", volume: 0.05 }],
  tick: [{ freq: 1200, at: 0, length: 0.05, type: "square", volume: 0.04 }],
  end: [
    { freq: 523, at: 0, length: 0.18 },
    { freq: 392, at: 0.16, length: 0.35 },
  ],
  victory: [
    { freq: 523, at: 0, length: 0.15, type: "triangle" },
    { freq: 659, at: 0.13, length: 0.15, type: "triangle" },
    { freq: 784, at: 0.26, length: 0.15, type: "triangle" },
    { freq: 1047, at: 0.39, length: 0.45, type: "triangle" },
  ],
};

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  return context;
}

/**
 * Browsers only allow sound after a user gesture: create and resume the
 * audio context on the first tap or key press.
 */
export function unlockAudioOnFirstGesture(): () => void {
  const unlock = () => {
    void audioContext()?.resume();
    remove();
  };
  const remove = () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  return remove;
}

export function playCue(cue: SoundCue): void {
  const ctx = audioContext();
  if (!ctx || ctx.state !== "running") return;
  const start = ctx.currentTime;
  for (const note of CUES[cue]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type ?? "sine";
    osc.frequency.value = note.freq;
    const t0 = start + note.at;
    const peak = note.volume ?? 0.12;
    // Quick attack, smooth decay: no click.
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + note.length + 0.02);
  }
}

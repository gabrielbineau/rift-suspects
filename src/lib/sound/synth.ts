/**
 * Short UI sounds, synthesised with the Web Audio API (no audio file, no
 * third-party asset). Browser only.
 *
 * Secret alerts (Double-face switch, Droid order) play the short, neutral
 * `secret` cue, which each player can turn off separately (REGLES.md §4).
 */

export type SoundCue =
  | "phase"
  | "reveal"
  | "points"
  | "tick"
  | "end"
  | "victory"
  | "secret"
  | "preview";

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
  // Two soft, identical blips: noticeable, but says nothing about the role.
  secret: [
    { freq: 740, at: 0, length: 0.12, type: "triangle" },
    { freq: 740, at: 0.18, length: 0.12, type: "triangle" },
  ],
  // Played when turning sounds on or setting the volume.
  preview: [{ freq: 880, at: 0, length: 0.18, type: "triangle" }],
};

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  return context;
}

/**
 * Browsers only allow sound after a user gesture: create and resume the
 * audio context on a tap or key press. Mobile browsers suspend it again when
 * the screen locks or the app goes to the background, so every gesture
 * resumes it if needed, not only the first one.
 */
export function unlockAudioOnGestures(): () => void {
  const unlock = () => {
    const ctx = audioContext();
    if (ctx && ctx.state !== "running") void ctx.resume();
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

/**
 * Plays a cue at `volume` (0 to 1). If the audio context was suspended (e.g.
 * after the screen locked), it tries to resume it first: browsers allow it
 * once the page has had a user gesture.
 */
export function playCue(cue: SoundCue, volume = 1): void {
  const ctx = audioContext();
  if (!ctx || volume <= 0) return;
  if (ctx.state === "running") schedule(ctx, cue, volume);
  else
    void ctx.resume().then(
      () => {
        if (ctx.state === "running") schedule(ctx, cue, volume);
      },
      () => {},
    );
}

function schedule(ctx: AudioContext, cue: SoundCue, volume: number): void {
  const start = ctx.currentTime;
  for (const note of CUES[cue]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type ?? "sine";
    osc.frequency.value = note.freq;
    const t0 = start + note.at;
    const peak = Math.max(0.0002, (note.volume ?? 0.12) * volume);
    // Quick attack, smooth decay: no click.
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + note.length + 0.02);
  }
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  setSecretAlertSound,
  setSoundEnabled,
  setSoundVolume,
  useSoundSettings,
} from "@/lib/hooks/useSound";
import { fr } from "@/lib/i18n/fr";
import { playCue } from "@/lib/sound/synth";

/**
 * Sound button of the header: opens a small panel to turn sounds on or off,
 * set the volume and the secret alerts' sound. Turning sounds on or letting go
 * of the volume slider plays a short preview at the chosen volume.
 */
export function SoundToggle() {
  const { enabled, volume, secretAlerts } = useSoundSettings();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const percent = Math.round(volume * 100);

  // Close on a click outside or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggleEnabled() {
    setSoundEnabled(!enabled);
    if (!enabled) playCue("preview", volume);
  }

  function preview() {
    if (enabled) playCue("preview", volume);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={fr.sound.label}
        aria-expanded={open}
        aria-controls={panelId}
        title={fr.sound.label}
        onClick={() => setOpen((o) => !o)}
        className="rounded-xl px-2.5 py-1 text-sm text-ink-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rift-400"
      >
        <span aria-hidden>{enabled && volume > 0 ? "🔊" : "🔇"}</span>
      </button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={fr.sound.label}
          className="absolute right-0 z-30 mt-2 flex w-64 flex-col gap-3 rounded-2xl border border-white/10 bg-ink-800 p-4 text-sm shadow-2xl"
        >
          <button
            type="button"
            aria-pressed={enabled}
            onClick={toggleEnabled}
            className="rounded-xl bg-white/10 px-3 py-2 font-semibold text-ink-100 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rift-400"
          >
            {enabled ? fr.sound.turnOff : fr.sound.turnOn}
          </button>
          <label className="flex flex-col gap-1 text-ink-200">
            <span className="flex justify-between">
              {fr.sound.volume}
              <span className="tabular-nums text-ink-400">{percent} %</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={percent}
              disabled={!enabled}
              onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
              onPointerUp={preview}
              onKeyUp={preview}
              className="accent-rift-400 disabled:opacity-40"
            />
          </label>
          <label className="flex items-start gap-2 text-ink-200">
            <input
              type="checkbox"
              checked={secretAlerts}
              disabled={!enabled}
              onChange={(e) => setSecretAlertSound(e.target.checked)}
              className="mt-0.5 accent-rift-400"
            />
            <span>
              {fr.sound.secretAlerts}
              <span className="block text-xs text-ink-400">
                {fr.sound.secretAlertsHint}
              </span>
            </span>
          </label>
        </div>
      )}
    </div>
  );
}

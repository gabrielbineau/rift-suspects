"use client";

import { setSoundEnabled, useSoundEnabled } from "@/lib/hooks/useSound";
import { fr } from "@/lib/i18n/fr";

/** Turns the short UI sounds on or off on this device. */
export function SoundToggle() {
  const enabled = useSoundEnabled();
  return (
    <button
      type="button"
      aria-pressed={enabled}
      aria-label={fr.sound.label}
      title={enabled ? fr.sound.turnOff : fr.sound.turnOn}
      onClick={() => setSoundEnabled(!enabled)}
      className="text-ink-300 focus-visible:outline-rift-400 rounded-xl px-2.5 py-1 text-sm hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span aria-hidden>{enabled ? "🔊" : "🔇"}</span>
    </button>
  );
}

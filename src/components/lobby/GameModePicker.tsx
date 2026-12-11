"use client";

import { GAME_MODES, type GameMode } from "@/lib/game";
import { fr } from "@/lib/i18n/fr";

/** "Draft / ARAM" choice of the host, as two radio cards. */
export function GameModePicker({
  value,
  onChange,
  name = "settings-game-mode",
  legend = fr.settings.gameMode,
}: {
  value: GameMode;
  onChange: (mode: GameMode) => void;
  /** Radio group name: unique on the page. */
  name?: string;
  legend?: string;
}) {
  return (
    <fieldset className="grid grid-cols-2 gap-2">
      <legend className="mb-2 text-sm text-ink-300">
        {legend}
      </legend>
      {GAME_MODES.map((mode) => (
        <label
          key={mode}
          className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-rift-400 ${
            value === mode
              ? "border-rift-400 bg-rift-500/15"
              : "border-white/10 hover:border-white/25"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={mode}
            checked={value === mode}
            onChange={() => onChange(mode)}
            className="sr-only"
          />
          <span className="font-semibold">{fr.gameModes[mode].label}</span>
          <span className="text-xs text-ink-400">
            {fr.gameModes[mode].hint}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

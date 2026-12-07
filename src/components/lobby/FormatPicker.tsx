"use client";

import { ROOM_FORMATS, type RoomFormat } from "@/lib/game";
import { fr } from "@/lib/i18n/fr";

interface FormatPickerProps {
  name: string;
  value: RoomFormat;
  onChange: (format: RoomFormat) => void;
  disabled?: boolean;
}

/** "1 équipe / 2 équipes" choice, as two radio cards. */
export function FormatPicker({
  name,
  value,
  onChange,
  disabled,
}: FormatPickerProps) {
  return (
    <fieldset className="grid grid-cols-2 gap-2" disabled={disabled}>
      <legend className="sr-only">{fr.settings.format}</legend>
      {ROOM_FORMATS.map((format) => (
        <label
          key={format}
          className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-violet-400 ${
            value === format
              ? "border-violet-400 bg-violet-500/15"
              : "border-white/10 hover:border-white/25"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={format}
            checked={value === format}
            onChange={() => onChange(format)}
            className="sr-only"
          />
          <span className="font-semibold">{fr.formats[format].label}</span>
          <span className="text-xs text-zinc-400">
            {fr.formats[format].hint}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

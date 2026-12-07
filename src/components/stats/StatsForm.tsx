"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextField } from "@/components/ui/TextField";
import { STAT_KEYS, statsInputSchema, type StatsInput } from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { fr } from "@/lib/i18n/fr";
import type { ActionResult } from "@/lib/server/action-result";

type Draft = Record<keyof StatsInput, string>;

const toDraft = (stats: StatsInput | null): Draft => ({
  kills: stats ? String(stats.kills) : "",
  deaths: stats ? String(stats.deaths) : "",
  assists: stats ? String(stats.assists) : "",
  damage: stats ? String(stats.damage) : "",
});

/** Digits only: "" stays invalid so that every field must be filled. */
function parseDraft(draft: Draft): StatsInput | null {
  const values = Object.fromEntries(
    STAT_KEYS.map((key) => [
      key,
      /^\d+$/.test(draft[key]) ? Number(draft[key]) : NaN,
    ]),
  );
  const parsed = statsInputSchema.safeParse(values);
  return parsed.success ? parsed.data : null;
}

interface StatsFormProps {
  /** Distinguishes the fields of several forms on the same page. */
  idPrefix: string;
  initial: StatsInput | null;
  onSubmit: (stats: StatsInput) => Promise<ActionResult>;
  onDone?: () => void;
  onCancel?: () => void;
}

/** Kills, deaths, assists and damage, with a numeric keyboard on phones. */
export function StatsForm({
  idPrefix,
  initial,
  onSubmit,
  onDone,
  onCancel,
}: StatsFormProps) {
  const [draft, setDraft] = useState(() => toDraft(initial));
  const { run, pending, error } = useAction();
  const stats = parseDraft(draft);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!stats) return;
        const result = await run(() => onSubmit(stats));
        if (result.ok) onDone?.();
      }}
    >
      <div className="grid grid-cols-3 gap-3">
        {(["kills", "deaths", "assists"] as const).map((key) => (
          <StatField
            key={key}
            id={`${idPrefix}-${key}`}
            label={fr.stats[key]}
            value={draft[key]}
            onChange={(value) => setDraft({ ...draft, [key]: value })}
          />
        ))}
      </div>
      <StatField
        id={`${idPrefix}-damage`}
        label={fr.stats.damage}
        value={draft.damage}
        onChange={(value) => setDraft({ ...draft, damage: value })}
      />
      <ErrorMessage code={error} />
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={!stats || pending}>
          {fr.stats.save}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            {fr.stats.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

function StatField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <TextField
      id={id}
      label={label}
      value={value}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="off"
      enterKeyHint="next"
      className="text-center tabular-nums"
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
    />
  );
}

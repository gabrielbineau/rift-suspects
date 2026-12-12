"use client";

import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { updateSettings } from "@/app/actions/lobby";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import {
  DEFAULT_SCORING,
  hasRequiredRole,
  IMPOSTOR_ROLE,
  ROLE_IDS,
  ROLES,
  rolesOfMode,
  roomSettingsSchema,
  type RoleId,
  type RoomSettings,
} from "@/lib/game";
import { useAction } from "@/lib/hooks/useAction";
import { fr } from "@/lib/i18n/fr";
import { FormatPicker } from "./FormatPicker";
import { GameModePicker } from "./GameModePicker";

/** The scale as plain nested records, so the form can edit any line generically. */
const scoreRecordSchema = z.record(
  z.string(),
  z.record(z.string(), z.number()),
);
type ScoreRecord = z.infer<typeof scoreRecordSchema>;
type Draft = Omit<RoomSettings, "scoring"> & { scoring: ScoreRecord };

const toDraft = (settings: RoomSettings): Draft => ({
  ...settings,
  scoring: scoreRecordSchema.parse(settings.scoring),
});

const isRoleId = (value: string): value is RoleId =>
  (ROLE_IDS as readonly string[]).includes(value);

function groupLabel(group: string): string {
  if (group === "universal") return fr.settings.universal;
  return isRoleId(group) ? ROLES[group].name : group;
}

const isScoreLine = (value: string): value is keyof typeof fr.scoreLines =>
  value in fr.scoreLines;

const lineLabel = (line: string) =>
  isScoreLine(line) ? fr.scoreLines[line] : line;

/** Number input that accepts temporary empty values while typing. */
function NumberField({
  id,
  label,
  value,
  onChange,
  min,
  max,
}: {
  id: string;
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-center justify-between gap-3 text-sm"
    >
      <span className="text-ink-300">{label}</span>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        className="w-20 rounded-lg border border-white/10 bg-ink-950 px-2 py-1.5 text-right text-ink-50 focus:border-rift-400 focus:outline-none"
      />
    </label>
  );
}

/** Host settings: format, active roles, impostors, rounds, durations, scoring scale. */
export function SettingsPanel({
  roomCode,
  settings,
  onDirtyChange,
}: {
  roomCode: string;
  settings: RoomSettings;
  /** Told when the host has changes not saved yet: the round must not start then. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { run, pending, error } = useAction();
  const [saved, setSaved] = useState(() => toDraft(settings));
  const [draft, setDraft] = useState(saved);
  const parsed = roomSettingsSchema.safeParse(draft);
  const droidRangeInvalid =
    draft.droidOrderMinMinutes > draft.droidOrderMaxMinutes;
  const bipolarRangeInvalid = draft.bipolarMinMinutes > draft.bipolarMaxMinutes;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  // When the stored settings change (Realtime), they become the saved
  // reference, and replace the draft unless it has local changes.
  const incomingJson = JSON.stringify(settings);
  const [lastIncoming, setLastIncoming] = useState(incomingJson);
  if (incomingJson !== lastIncoming) {
    const incoming = toDraft(settings);
    setLastIncoming(incomingJson);
    setSaved(incoming);
    if (!dirty) setDraft(incoming);
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  // The roles of the chosen mode: each mode keeps its own list.
  const modeRoles = draft.activeRoles[draft.gameMode];
  const impostorActive = modeRoles.includes(IMPOSTOR_ROLE);
  function toggleRole(role: RoleId, on: boolean) {
    const toggled = rolesOfMode(draft.gameMode).filter((r) =>
      r === role ? on : modeRoles.includes(r),
    );
    set("activeRoles", {
      ...draft.activeRoles,
      // Turning a role off also turns off the roles that need it (the Escroc).
      [draft.gameMode]: toggled.filter((r) => hasRequiredRole(r, toggled)),
    });
  }

  function setPoint(group: string, line: string, value: number) {
    setDraft((d) => ({
      ...d,
      scoring: {
        ...d.scoring,
        [group]: { ...d.scoring[group], [line]: value },
      },
    }));
  }

  async function save() {
    if (!parsed.success) return;
    const result = await run(() => updateSettings(roomCode, parsed.data));
    if (result.ok) setSaved(draft);
  }

  return (
    <Card className="flex flex-col gap-5">
      <h2 className="text-lg font-semibold">{fr.settings.title}</h2>

      <FormatPicker
        name="settings-format"
        value={draft.format}
        onChange={(format) => set("format", format)}
      />

      <GameModePicker
        value={draft.gameMode}
        onChange={(mode) => set("gameMode", mode)}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm text-ink-300">
          {fr.settings.rolesOfMode(fr.gameModes[draft.gameMode].label)}
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {rolesOfMode(draft.gameMode).map((role) => {
            const required = ROLES[role].requires;
            const blocked = !hasRequiredRole(role, modeRoles);
            const requiresId = `role-requires-${role}`;
            // The requirement is a description, not part of the checkbox name.
            return (
              <div
                key={role}
                className={`flex flex-col rounded-lg bg-white/5 px-3 py-2 text-sm ${blocked ? "opacity-50" : ""}`}
              >
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-rift-500"
                    checked={modeRoles.includes(role)}
                    disabled={blocked}
                    aria-describedby={
                      required !== null ? requiresId : undefined
                    }
                    onChange={(e) => toggleRole(role, e.target.checked)}
                  />
                  <span>
                    <span className="font-medium">{ROLES[role].name}</span>
                    {ROLES[role].origin === "house" && (
                      <span className="text-xs text-amber-300">
                        {" "}
                        {fr.settings.houseRole}
                      </span>
                    )}
                  </span>
                </label>
                {required !== null && (
                  <span id={requiresId} className="pl-6 text-xs text-ink-400">
                    {fr.settings.requires(ROLES[required].name)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        <label
          htmlFor="impostors"
          className="flex items-center justify-between gap-3 text-sm"
        >
          <span className="text-ink-300">
            {fr.settings.impostors}
            <span className="block text-xs text-ink-400">
              {impostorActive
                ? fr.settings.impostorsHint
                : fr.settings.impostorsOff}
            </span>
          </span>
          <select
            id="impostors"
            disabled={!impostorActive}
            value={draft.impostorsPerTeam}
            onChange={(e) =>
              set("impostorsPerTeam", e.target.value === "2" ? 2 : 1)
            }
            className="rounded-lg border border-white/10 bg-ink-950 px-2 py-1.5"
          >
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 accent-rift-500"
            checked={draft.duplicateRoles}
            onChange={(e) => set("duplicateRoles", e.target.checked)}
          />
          <span>
            {fr.settings.duplicateRoles}
            <span className="block text-xs text-ink-400">
              {fr.settings.duplicateRolesHint}
            </span>
          </span>
        </label>
        <NumberField
          id="rounds"
          label={fr.settings.rounds}
          value={draft.rounds}
          min={1}
          max={20}
          onChange={(v) => set("rounds", v)}
        />
        <NumberField
          id="voting"
          label={fr.settings.votingSeconds}
          value={draft.votingSeconds}
          min={30}
          max={1800}
          onChange={(v) => set("votingSeconds", v)}
        />
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 accent-rift-500"
            checked={draft.votedRuleChecks}
            onChange={(e) => set("votedRuleChecks", e.target.checked)}
          />
          <span>
            {fr.settings.votedRuleChecks}
            <span className="block text-xs text-ink-400">
              {fr.settings.votedRuleChecksHint}
            </span>
          </span>
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">
          {fr.settings.timings}
          <span className="block text-xs font-normal text-ink-400">
            {fr.settings.timingsHint}
          </span>
        </legend>
        <NumberField
          id="droid-min"
          label={fr.settings.droidOrderMinMinutes}
          value={draft.droidOrderMinMinutes}
          min={1}
          max={20}
          onChange={(v) => set("droidOrderMinMinutes", v)}
        />
        <NumberField
          id="droid-max"
          label={fr.settings.droidOrderMaxMinutes}
          value={draft.droidOrderMaxMinutes}
          min={1}
          max={20}
          onChange={(v) => set("droidOrderMaxMinutes", v)}
        />
        {droidRangeInvalid && (
          <p role="alert" className="text-sm text-rose-300">
            {fr.settings.droidMinAboveMax}
          </p>
        )}
        <NumberField
          id="two-face"
          label={fr.settings.twoFaceSwitchMinutes}
          value={draft.twoFaceSwitchMinutes}
          min={1}
          max={20}
          onChange={(v) => set("twoFaceSwitchMinutes", v)}
        />
        <NumberField
          id="bipolar-min"
          label={fr.settings.bipolarMinMinutes}
          value={draft.bipolarMinMinutes}
          min={1}
          max={20}
          onChange={(v) => set("bipolarMinMinutes", v)}
        />
        <NumberField
          id="bipolar-max"
          label={fr.settings.bipolarMaxMinutes}
          value={draft.bipolarMaxMinutes}
          min={1}
          max={20}
          onChange={(v) => set("bipolarMaxMinutes", v)}
        />
        {bipolarRangeInvalid && (
          <p role="alert" className="text-sm text-rose-300">
            {fr.settings.bipolarMinAboveMax}
          </p>
        )}
        <NumberField
          id="chatterbox"
          label={fr.settings.chatterboxWordMinutes}
          value={draft.chatterboxWordMinutes}
          min={1}
          max={20}
          onChange={(v) => set("chatterboxWordMinutes", v)}
        />
      </fieldset>

      <details className="rounded-xl bg-white/5 p-3">
        <summary className="cursor-pointer text-sm font-medium">
          {fr.settings.advanced}
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Object.entries(draft.scoring).map(([group, lines]) => (
            <fieldset key={group} className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">
                {groupLabel(group)}
              </legend>
              {Object.entries(lines).map(([line, value]) => (
                <NumberField
                  key={line}
                  id={`scoring-${group}-${line}`}
                  label={lineLabel(line)}
                  value={value}
                  min={-20}
                  max={20}
                  onChange={(v) => setPoint(group, line, v)}
                />
              ))}
            </fieldset>
          ))}
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="mt-3"
          onClick={() =>
            set("scoring", scoreRecordSchema.parse(DEFAULT_SCORING))
          }
        >
          {fr.settings.resetScoring}
        </Button>
      </details>

      <ErrorMessage code={error ?? (parsed.success ? null : "INVALID_INPUT")} />
      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={!dirty || !parsed.success || pending}>
          {fr.settings.save}
        </Button>
        <span className="text-sm text-ink-400">
          {dirty ? fr.settings.unsaved : fr.settings.saved}
        </span>
      </div>
    </Card>
  );
}

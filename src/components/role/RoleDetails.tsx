import {
  getRole,
  type RoleId,
  type RoomSettings,
  type SecretInfo,
} from "@/lib/game";
import type { PlayerRow } from "@/lib/hooks/useRoom";
import { fr } from "@/lib/i18n/fr";

/** The player's own role and secret info. Only ever rendered for its owner. */
export function RoleDetails({
  role,
  secret,
  players,
  settings,
}: {
  role: RoleId;
  secret: SecretInfo | null;
  players: PlayerRow[];
  /** For the role timings set by the host. */
  settings: RoomSettings;
}) {
  const definition = getRole(role);
  return (
    <div
      className="flex flex-col items-center gap-2"
      data-testid="role-details"
    >
      <span className="text-2xl font-bold text-rift-200">
        {definition.name}
      </span>
      <span className="text-ink-100">{definition.objective}</span>
      <span className="text-sm text-ink-400">{definition.description}</span>
      <SecretLine
        role={role}
        secret={secret}
        players={players}
        settings={settings}
      />
    </div>
  );
}

function SecretLine({
  role,
  secret,
  players,
  settings,
}: {
  role: RoleId;
  secret: SecretInfo | null;
  players: PlayerRow[];
  settings: RoomSettings;
}) {
  const nickname = (id: string) =>
    players.find((p) => p.id === id)?.nickname ?? fr.secret.unknownPlayer;
  const box = (text: string, hint?: string) => (
    <span className="mt-2 rounded-lg bg-rift-500/15 px-3 py-2 text-sm text-rift-100">
      {text}
      {hint && <span className="block text-xs text-rift-300">{hint}</span>}
    </span>
  );

  if (role === "droid")
    return box(
      fr.secret.droid(
        settings.droidOrderMinMinutes,
        settings.droidOrderMaxMinutes,
      ),
    );
  if (!secret) return null;
  switch (secret.kind) {
    case "romeo":
      return box(
        fr.secret.soulmate(nickname(secret.soulmateId)),
        fr.secret.soulmateHint,
      );
    case "oracle":
      return box(
        fr.secret.oracle(
          nickname(secret.targetId),
          getRole(secret.targetRole).name,
        ),
      );
    case "chatterbox":
      return box(
        fr.secret.word(secret.word),
        fr.secret.wordEvery(settings.chatterboxWordMinutes),
      );
    case "twoFace":
      return box(
        fr.secret.twoFaceStart(fr.twoFaceModes[secret.startMode]),
        fr.secret.twoFaceEvery(settings.twoFaceSwitchMinutes),
      );
    case "bipolar":
      return box(
        fr.secret.bipolarStart(fr.bipolarMoods[secret.startMood]),
        fr.secret.bipolarEvery(
          settings.bipolarMinMinutes,
          settings.bipolarMaxMinutes,
        ),
      );
  }
}

import { Card } from "@/components/ui/Card";
import { activeRolesOf, ROLES, type RoomSettings } from "@/lib/game";
import { fr } from "@/lib/i18n/fr";

/** Read-only settings for players who are not the host. */
export function SettingsSummary({ settings }: { settings: RoomSettings }) {
  return (
    <Card className="flex flex-col gap-2 text-sm">
      <h2 className="text-lg font-semibold">{fr.settings.summaryTitle}</h2>
      <p className="text-ink-300">
        {fr.settings.summary({
          mode: fr.gameModes[settings.gameMode].label,
          format: fr.formats[settings.format].label,
          rounds: settings.rounds,
          roles: activeRolesOf(settings).length,
          duplicateRoles: settings.duplicateRoles,
          voting: settings.votingSeconds,
        })}
      </p>
      <p className="text-ink-300">
        {fr.settings.timingsSummary({
          droidMin: settings.droidOrderMinMinutes,
          droidMax: settings.droidOrderMaxMinutes,
          twoFace: settings.twoFaceSwitchMinutes,
          bipolarMin: settings.bipolarMinMinutes,
          bipolarMax: settings.bipolarMaxMinutes,
          chatterbox: settings.chatterboxWordMinutes,
        })}
      </p>
      <p className="text-ink-400">
        {activeRolesOf(settings)
          .map((role) => ROLES[role].name)
          .join(" · ")}
      </p>
    </Card>
  );
}

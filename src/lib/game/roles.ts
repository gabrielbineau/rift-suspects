import { fr } from "@/lib/i18n/fr";
import { GAME_MODES, ROLE_IDS, type GameMode, type RoleId } from "./types";

/** What a role learns or receives on top of its role (REGLES.md §3). */
export type SecretInfoKind =
  | "none"
  | "soulmate"
  | "oracleVision"
  | "secretWord"
  | "twoFaceMode"
  | "bipolarMood"
  | "droidOrders";

export interface RoleDefinition {
  id: RoleId;
  name: string;
  objective: string;
  description: string;
  /** "amongLegends" roles are on by default, "house" roles are off by default. */
  origin: "amongLegends" | "house";
  enabledByDefault: boolean;
  secretInfo: SecretInfoKind;
  /** Modes the role exists in: both by default, the Néophyte in ARAM only. */
  modes: readonly GameMode[];
  /** Role that must be active for this one to be: the Escroc needs the Impostor. */
  requires: RoleId | null;
}

type RoleMeta = Pick<RoleDefinition, "origin" | "secretInfo"> &
  Partial<Pick<RoleDefinition, "modes" | "requires">>;

const META: Record<RoleId, RoleMeta> = {
  impostor: { origin: "amongLegends", secretInfo: "none" },
  superhero: { origin: "amongLegends", secretInfo: "none" },
  serpentine: { origin: "amongLegends", secretInfo: "none" },
  droid: { origin: "amongLegends", secretInfo: "droidOrders" },
  twoFace: { origin: "amongLegends", secretInfo: "twoFaceMode" },
  romeo: { origin: "amongLegends", secretInfo: "soulmate" },
  // Scored on Impostor votes: pointless in a round without Impostor.
  swindler: {
    origin: "amongLegends",
    secretInfo: "none",
    requires: "impostor",
  },
  oracle: { origin: "house", secretInfo: "oracleVision" },
  chatterbox: { origin: "house", secretInfo: "secretWord" },
  // ARAM only: the role is about the augments, which Draft does not have.
  neophyte: { origin: "house", secretInfo: "none", modes: ["aram"] },
  mime: { origin: "house", secretInfo: "none" },
  thief: { origin: "house", secretInfo: "none" },
  bipolar: { origin: "house", secretInfo: "bipolarMood" },
};

export const ROLES: Readonly<Record<RoleId, RoleDefinition>> =
  Object.fromEntries(
    ROLE_IDS.map((id) => [
      id,
      {
        id,
        ...fr.roles[id],
        ...META[id],
        enabledByDefault: META[id].origin === "amongLegends",
        modes: META[id].modes ?? (GAME_MODES as readonly GameMode[]),
        requires: META[id].requires ?? null,
      },
    ]),
  ) as Record<RoleId, RoleDefinition>;

/** Roles that exist in a mode. */
export function rolesOfMode(mode: GameMode): RoleId[] {
  return ROLE_IDS.filter((id) => ROLES[id].modes.includes(mode));
}

/** Roles active by default in each mode: the Among Legends roles. */
export const DEFAULT_ACTIVE_ROLES: Readonly<
  Record<GameMode, readonly RoleId[]>
> = {
  draft: rolesOfMode("draft").filter((id) => ROLES[id].enabledByDefault),
  aram: rolesOfMode("aram").filter((id) => ROLES[id].enabledByDefault),
};

/**
 * The Impostor: optional, but when active every team gets 1 (or 2) of them,
 * dealt apart from the other roles (REGLES.md §3).
 */
export const IMPOSTOR_ROLE: RoleId = "impostor";

/** Whether a role can be active with these active roles: its required role is there. */
export function hasRequiredRole(
  role: RoleId,
  activeRoles: readonly RoleId[],
): boolean {
  const required = ROLES[role].requires;
  return required === null || activeRoles.includes(required);
}

/**
 * Roles whose rule ("consigne") can be put to a team vote. The Bavard is not
 * one of them: he ticks the words he placed himself (REGLES.md §7).
 */
export const RULE_CHECKED_ROLES: readonly RoleId[] = ["romeo", "droid"];

export function getRole(id: RoleId): RoleDefinition {
  return ROLES[id];
}

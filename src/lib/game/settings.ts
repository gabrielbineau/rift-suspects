import { z } from "zod";
import { DEFAULT_ACTIVE_ROLES, hasRequiredRole, rolesOfMode } from "./roles";
import {
  GAME_MODES,
  ROLE_IDS,
  ROOM_FORMATS,
  type GameMode,
  type RoleId,
  type RoomSettings,
  type ScoringScale,
} from "./types";

/** Default scoring scale, from docs/REGLES.md §7. */
export const DEFAULT_SCORING: ScoringScale = {
  universal: {
    correctGuess: 1,
    wrongGuess: -1,
    discovered: -1,
    undiscovered: 1,
  },
  impostor: { win: -3, loss: 2, notDesignatedImpostor: 1 },
  superhero: { win: 2, loss: -3, topDamage: 1, topAssists: 1, topKills: 1 },
  serpentine: { win: 2, loss: -2, topDamage: 1, topDeaths: 1 },
  twoFace: { goodTiming: 2 },
  romeo: { win: 2, loss: -2, ruleRespected: 1 },
  droid: { win: 2, loss: -2, ruleRespected: 1 },
  swindler: { win: 2, loss: -3, designatedImpostor: 1 },
  oracle: { win: 2, loss: -2 },
  neophyte: { win: 2, loss: -2 },
  mime: { win: 2, loss: -2 },
  thief: { win: 2, loss: -2, topKills: 1, fewestDamage: 1 },
  bipolar: { win: 2, loss: -2 },
  chatterbox: {
    win: 2,
    loss: -2,
    wordsUnder25: -2,
    wordsUnder50: -1,
    wordsOver50: 1,
    wordsOver75: 2,
  },
};

export const DEFAULT_SETTINGS: RoomSettings = {
  format: "single",
  gameMode: "draft",
  activeRoles: {
    draft: [...DEFAULT_ACTIVE_ROLES.draft],
    aram: [...DEFAULT_ACTIVE_ROLES.aram],
  },
  impostorsPerTeam: 1,
  duplicateRoles: false,
  rounds: 3,
  votingSeconds: 240,
  droidOrderMinMinutes: 4,
  droidOrderMaxMinutes: 7,
  twoFaceSwitchMinutes: 7,
  bipolarMinMinutes: 5,
  bipolarMaxMinutes: 7,
  chatterboxWordMinutes: 5,
  votedRuleChecks: false,
  scoring: DEFAULT_SCORING,
};

/** A point value of the scale: an integer, falling back to its default when missing. */
const pts = (fallback: number) =>
  z.number().int().min(-20).max(20).default(fallback);

const d = DEFAULT_SCORING;

/**
 * Active roles of one mode: roles of that mode, no duplicate, and each role's
 * required role with it (no Escroc without the Impostor).
 */
function activeRolesOfModeSchema(mode: GameMode) {
  return z
    .array(z.enum(ROLE_IDS))
    .refine((roles) => new Set(roles).size === roles.length, {
      message: "duplicateRole",
    })
    .refine((roles) => roles.every((r) => hasRequiredRole(r, roles)), {
      message: "roleRequirementMissing",
    })
    .refine((roles) => roles.every((r) => rolesOfMode(mode).includes(r)), {
      message: "roleNotInMode",
    })
    .default(() => [...DEFAULT_ACTIVE_ROLES[mode]]);
}

/** Interval of a role's secret events, in whole minutes (1 to 20). */
const minutes = (fallback: number) =>
  z.number().int().min(1).max(20).default(fallback);

export const scoringScaleSchema = z
  .object({
    universal: z
      .object({
        correctGuess: pts(d.universal.correctGuess),
        wrongGuess: pts(d.universal.wrongGuess),
        discovered: pts(d.universal.discovered),
        undiscovered: pts(d.universal.undiscovered),
      })
      .prefault({}),
    impostor: z
      .object({
        win: pts(d.impostor.win),
        loss: pts(d.impostor.loss),
        notDesignatedImpostor: pts(d.impostor.notDesignatedImpostor),
      })
      .prefault({}),
    superhero: z
      .object({
        win: pts(d.superhero.win),
        loss: pts(d.superhero.loss),
        topDamage: pts(d.superhero.topDamage),
        topAssists: pts(d.superhero.topAssists),
        topKills: pts(d.superhero.topKills),
      })
      .prefault({}),
    serpentine: z
      .object({
        win: pts(d.serpentine.win),
        loss: pts(d.serpentine.loss),
        topDamage: pts(d.serpentine.topDamage),
        topDeaths: pts(d.serpentine.topDeaths),
      })
      .prefault({}),
    twoFace: z.object({ goodTiming: pts(d.twoFace.goodTiming) }).prefault({}),
    romeo: z
      .object({
        win: pts(d.romeo.win),
        loss: pts(d.romeo.loss),
        ruleRespected: pts(d.romeo.ruleRespected),
      })
      .prefault({}),
    droid: z
      .object({
        win: pts(d.droid.win),
        loss: pts(d.droid.loss),
        ruleRespected: pts(d.droid.ruleRespected),
      })
      .prefault({}),
    swindler: z
      .object({
        win: pts(d.swindler.win),
        loss: pts(d.swindler.loss),
        designatedImpostor: pts(d.swindler.designatedImpostor),
      })
      .prefault({}),
    oracle: z
      .object({ win: pts(d.oracle.win), loss: pts(d.oracle.loss) })
      .prefault({}),
    neophyte: z
      .object({ win: pts(d.neophyte.win), loss: pts(d.neophyte.loss) })
      .prefault({}),
    mime: z
      .object({ win: pts(d.mime.win), loss: pts(d.mime.loss) })
      .prefault({}),
    thief: z
      .object({
        win: pts(d.thief.win),
        loss: pts(d.thief.loss),
        topKills: pts(d.thief.topKills),
        fewestDamage: pts(d.thief.fewestDamage),
      })
      .prefault({}),
    bipolar: z
      .object({ win: pts(d.bipolar.win), loss: pts(d.bipolar.loss) })
      .prefault({}),
    chatterbox: z
      .object({
        win: pts(d.chatterbox.win),
        loss: pts(d.chatterbox.loss),
        wordsUnder25: pts(d.chatterbox.wordsUnder25),
        wordsUnder50: pts(d.chatterbox.wordsUnder50),
        wordsOver50: pts(d.chatterbox.wordsOver50),
        wordsOver75: pts(d.chatterbox.wordsOver75),
      })
      .prefault({}),
  })
  .prefault({});

export const roomSettingsSchema = z
  .object({
    format: z.enum(ROOM_FORMATS).default(DEFAULT_SETTINGS.format),
    gameMode: z.enum(GAME_MODES).default(DEFAULT_SETTINGS.gameMode),
    activeRoles: z.preprocess(
      // Settings saved before v1.1 hold one list: it applies to both modes.
      (value) => (Array.isArray(value) ? { draft: value, aram: value } : value),
      z
        .object({
          draft: activeRolesOfModeSchema("draft"),
          aram: activeRolesOfModeSchema("aram"),
        })
        .prefault({}),
    ),
    impostorsPerTeam: z
      .union([z.literal(1), z.literal(2)])
      .default(DEFAULT_SETTINGS.impostorsPerTeam),
    duplicateRoles: z.boolean().default(DEFAULT_SETTINGS.duplicateRoles),
    rounds: z.number().int().min(1).max(20).default(DEFAULT_SETTINGS.rounds),
    // Settings saved before v1.1 may still carry `debateSeconds`: unknown keys
    // are dropped by the schema.
    votingSeconds: z
      .number()
      .int()
      .min(30)
      .max(1800)
      .default(DEFAULT_SETTINGS.votingSeconds),
    droidOrderMinMinutes: minutes(DEFAULT_SETTINGS.droidOrderMinMinutes),
    droidOrderMaxMinutes: minutes(DEFAULT_SETTINGS.droidOrderMaxMinutes),
    twoFaceSwitchMinutes: minutes(DEFAULT_SETTINGS.twoFaceSwitchMinutes),
    bipolarMinMinutes: minutes(DEFAULT_SETTINGS.bipolarMinMinutes),
    bipolarMaxMinutes: minutes(DEFAULT_SETTINGS.bipolarMaxMinutes),
    chatterboxWordMinutes: minutes(DEFAULT_SETTINGS.chatterboxWordMinutes),
    votedRuleChecks: z.boolean().default(DEFAULT_SETTINGS.votedRuleChecks),
    scoring: scoringScaleSchema,
  })
  .refine((s) => s.droidOrderMinMinutes <= s.droidOrderMaxMinutes, {
    message: "droidMinAboveMax",
    path: ["droidOrderMaxMinutes"],
  })
  .refine((s) => s.bipolarMinMinutes <= s.bipolarMaxMinutes, {
    message: "bipolarMinAboveMax",
    path: ["bipolarMaxMinutes"],
  });

// Compile-time check: the schema output and RoomSettings must stay identical.
type SchemaOutput = z.output<typeof roomSettingsSchema>;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const schemaMatchesType: Equal<SchemaOutput, RoomSettings> = true;
void schemaMatchesType;

/** The active roles of the chosen mode: the ones dealt and voted on. */
export function activeRolesOf(
  settings: Pick<RoomSettings, "gameMode" | "activeRoles">,
): RoleId[] {
  return settings.activeRoles[settings.gameMode];
}

/**
 * The settings of the next round, in the mode the host picked for it
 * (REGLES.md §2): the mode can change between two rounds, the role lists and
 * every other setting stay.
 */
export function withGameMode(
  settings: RoomSettings,
  mode: GameMode,
): RoomSettings {
  return { ...settings, gameMode: mode };
}

/** Validates untrusted settings (e.g. a jsonb column or a form) and fills in defaults. */
export function parseSettings(input: unknown): RoomSettings {
  return roomSettingsSchema.parse(input);
}

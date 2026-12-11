import { z } from "zod";
import { BIPOLAR_MOODS, ROLE_IDS, type SecretInfo } from "./types";

export const secretInfoSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("romeo"), soulmateId: z.string().min(1) }),
  z.object({
    kind: z.literal("oracle"),
    targetId: z.string().min(1),
    targetRole: z.enum(ROLE_IDS),
  }),
  z.object({ kind: z.literal("chatterbox"), word: z.string().min(1) }),
  z.object({
    kind: z.literal("twoFace"),
    startMode: z.enum(["ally", "impostor"]),
  }),
  z.object({
    kind: z.literal("bipolar"),
    startMood: z.enum(BIPOLAR_MOODS),
    switchAtSeconds: z.array(z.number().int().min(0)),
  }),
]) satisfies z.ZodType<SecretInfo>;

/** Validates the `secret` stored with a role (jsonb). Null when absent or malformed. */
export function parseSecretInfo(input: unknown): SecretInfo | null {
  const parsed = secretInfoSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

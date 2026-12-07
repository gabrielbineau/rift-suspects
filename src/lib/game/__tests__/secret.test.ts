import { describe, expect, it } from "vitest";
import { parseSecretInfo } from "../secret";

describe("secret info parsing", () => {
  it("accepts every kind of secret produced by assignRoles", () => {
    expect(parseSecretInfo({ kind: "romeo", soulmateId: "p2" })).toEqual({
      kind: "romeo",
      soulmateId: "p2",
    });
    expect(
      parseSecretInfo({ kind: "oracle", targetId: "p3", targetRole: "droid" }),
    ).toEqual({ kind: "oracle", targetId: "p3", targetRole: "droid" });
    expect(parseSecretInfo({ kind: "chatterbox", word: "parapluie" })).toEqual({
      kind: "chatterbox",
      word: "parapluie",
    });
    expect(parseSecretInfo({ kind: "twoFace", startMode: "impostor" })).toEqual(
      { kind: "twoFace", startMode: "impostor" },
    );
  });

  it("returns null for no secret or a malformed one", () => {
    expect(parseSecretInfo(null)).toBeNull();
    expect(
      parseSecretInfo({ kind: "twoFace", startMode: "neutral" }),
    ).toBeNull();
    expect(parseSecretInfo({ kind: "oracle", targetId: "p3" })).toBeNull();
    expect(parseSecretInfo("romeo")).toBeNull();
  });
});

import { fr } from "@/lib/i18n/fr";
import type { ActionErrorCode } from "@/lib/server/action-result";

/** Shows the French message of a Server Action error code, if any. */
export function ErrorMessage({ code }: { code: ActionErrorCode | null }) {
  if (!code) return null;
  return (
    <p role="alert" className="text-sm text-rose-300">
      {fr.errors[code]}
    </p>
  );
}

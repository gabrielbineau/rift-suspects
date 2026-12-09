import type { Metadata } from "next";
import Link from "next/link";
import { RulesDocument } from "@/components/rules/RulesDocument";
import { fr } from "@/lib/i18n/fr";

export const metadata: Metadata = {
  title: `${fr.rules.title} · ${fr.common.appName}`,
  description: fr.rules.description,
};

/**
 * « Règles » page, for direct links. Elsewhere, the rules open in an overlay
 * (RulesOverlay) so the player never leaves their screen.
 */
export default function RulesPage() {
  return (
    <main
      id="contenu"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-8"
    >
      <Link href="/" className="w-fit text-sm text-rift-300 underline">
        {fr.common.backHome}
      </Link>
      <RulesDocument />
    </main>
  );
}

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { Markdown } from "@/components/rules/Markdown";
import { fr } from "@/lib/i18n/fr";
import { inlineText, parseMarkdown, type Block } from "@/lib/markdown";

export const metadata: Metadata = {
  title: `${fr.rules.title} · ${fr.common.appName}`,
  description: fr.rules.description,
};

/**
 * « Règles » page: docs/REGLES.md itself (the source of truth), read when the
 * page is built, without its developer notes.
 */
export default function RulesPage() {
  const blocks = parseMarkdown(
    readFileSync(join(process.cwd(), "docs", "REGLES.md"), "utf8"),
  );
  // The document's title comes first, then the table of contents.
  const first = blocks[0];
  const title = first?.type === "heading" && first.level === 1 ? first : null;
  const body = title ? blocks.slice(1) : blocks;
  const sections = body.filter(
    (b): b is Extract<Block, { type: "heading" }> =>
      b.type === "heading" && b.level === 2,
  );

  return (
    <main
      id="contenu"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-8"
    >
      <Link href="/" className="w-fit text-sm text-rift-300 underline">
        {fr.common.backHome}
      </Link>
      {title && <Markdown blocks={[title]} />}
      <nav
        aria-label={fr.rules.contents}
        className="rounded-2xl border border-white/10 bg-ink-900/70 p-4"
      >
        <h2 className="mb-2 text-sm font-semibold tracking-wide text-ink-300 uppercase">
          {fr.rules.contents}
        </h2>
        <ol className="grid gap-1 text-sm sm:grid-cols-2">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-rift-200 hover:underline">
                {inlineText(s.content)}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <article className="flex flex-col gap-4">
        <Markdown blocks={body} />
      </article>
    </main>
  );
}

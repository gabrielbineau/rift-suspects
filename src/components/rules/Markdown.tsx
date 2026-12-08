import type { Block, Inline, List } from "@/lib/markdown";

/** Renders blocks parsed by `parseMarkdown`, in the site's dark style. */
export function Markdown({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </>
  );
}

const HEADING_STYLES: Record<number, string> = {
  1: "text-rift-gradient text-3xl font-black tracking-tight sm:text-4xl",
  2: "mt-6 scroll-mt-6 text-2xl font-bold text-ink-50",
  3: "mt-4 scroll-mt-6 text-lg font-semibold text-rift-200",
};

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "heading": {
      const level = Math.min(block.level, 4);
      const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4";
      return (
        <Tag id={block.id} className={HEADING_STYLES[level] ?? "font-semibold"}>
          <InlineView content={block.content} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="leading-relaxed text-ink-200">
          <InlineView content={block.content} />
        </p>
      );
    case "list":
      return <ListView list={block} />;
    case "table":
      return (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-white/5 text-ink-100">
              <tr>
                {block.header.map((cell, i) => (
                  <th key={i} scope="col" className="px-3 py-2 font-semibold">
                    <InlineView content={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r} className="border-t border-white/5 align-top">
                  {row.map((cell, c) => (
                    <td key={c} className="px-3 py-2 text-ink-200">
                      <InlineView content={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "quote":
      return (
        <blockquote className="flex flex-col gap-3 rounded-r-xl border-l-4 border-rift-500/60 bg-rift-500/5 px-4 py-3">
          <Markdown blocks={block.children} />
        </blockquote>
      );
    case "code":
      return (
        <pre className="overflow-x-auto rounded-xl bg-ink-950 px-4 py-3 font-mono text-sm text-rift-100">
          {block.text}
        </pre>
      );
    case "rule":
      return <hr className="border-white/10" />;
  }
}

function ListView({ list }: { list: List }) {
  const Tag = list.ordered ? "ol" : "ul";
  return (
    <Tag
      className={`flex flex-col gap-1 pl-6 text-ink-200 ${list.ordered ? "list-decimal" : "list-disc"} marker:text-rift-400`}
    >
      {list.items.map((item, i) => (
        <li key={i} className="leading-relaxed">
          <InlineView content={item.content} />
          {item.children && <ListView list={item.children} />}
        </li>
      ))}
    </Tag>
  );
}

function InlineView({ content }: { content: Inline[] }) {
  return (
    <>
      {content.map((node, i) => {
        switch (node.type) {
          case "text":
            return node.text;
          case "strong":
            return (
              <strong key={i} className="font-semibold text-ink-50">
                <InlineView content={node.children} />
              </strong>
            );
          case "em":
            return (
              <em key={i}>
                <InlineView content={node.children} />
              </em>
            );
          case "code":
            return (
              <code
                key={i}
                className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.9em] text-rift-100"
              >
                {node.text}
              </code>
            );
          case "link":
            return (
              <a key={i} href={node.href} className="text-rift-300 underline">
                <InlineView content={node.children} />
              </a>
            );
        }
      })}
    </>
  );
}

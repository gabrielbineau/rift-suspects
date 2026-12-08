/**
 * Tiny Markdown parser for docs/REGLES.md, so the « Règles » page shows the
 * rules document itself (no copy to keep in sync). It covers the subset the
 * document uses: headings, paragraphs, lists, tables, quotes, code blocks,
 * rules, and inline bold, italics, code and links.
 *
 * Text between `<!-- dev -->` and `<!-- /dev -->` is for developers and is
 * dropped. Other HTML comments are dropped too.
 */

export type Inline =
  | { type: "text"; text: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: Inline[] };

export interface ListItem {
  content: Inline[];
  children: List | null;
}

export interface List {
  type: "list";
  ordered: boolean;
  items: ListItem[];
}

export type Block =
  | { type: "heading"; level: number; id: string; content: Inline[] }
  | { type: "paragraph"; content: Inline[] }
  | List
  | { type: "table"; header: Inline[][]; rows: Inline[][][] }
  | { type: "quote"; children: Block[] }
  | { type: "code"; text: string }
  | { type: "rule" };

/** Removes developer-only parts and HTML comments. */
export function stripDevNotes(source: string): string {
  return source
    .replace(/<!--\s*dev\s*-->[\s\S]*?<!--\s*\/dev\s*-->\n?/g, "")
    .replace(/<!--[\s\S]*?-->\n?/g, "");
}

/** Anchor id of a heading: "7. Points" → "7-points". */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const INLINE =
  /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*?)\*/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest.length > 0) {
    const match = INLINE.exec(rest);
    if (!match) {
      out.push({ type: "text", text: rest });
      break;
    }
    if (match.index > 0)
      out.push({ type: "text", text: rest.slice(0, match.index) });
    const [whole, strong, code, linkText, href, em] = match;
    if (strong !== undefined)
      out.push({ type: "strong", children: parseInline(strong) });
    else if (code !== undefined) out.push({ type: "code", text: code });
    else if (linkText !== undefined && href !== undefined)
      out.push({ type: "link", href, children: parseInline(linkText) });
    else if (em !== undefined)
      out.push({ type: "em", children: parseInline(em) });
    rest = rest.slice(match.index + whole.length);
  }
  return out;
}

/** Plain text of inline content (for heading ids). */
export function inlineText(content: Inline[]): string {
  return content
    .map((node) =>
      node.type === "text" || node.type === "code"
        ? node.text
        : inlineText(node.children),
    )
    .join("");
}

const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
const isTableSeparator = (line: string) => /^\s*\|[\s|:-]+\|\s*$/.test(line);

function splitRow(line: string): Inline[][] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => parseInline(cell.trim()));
}

function parseList(lines: string[], start: number): [List, number] {
  const first = LIST_ITEM.exec(lines[start] ?? "");
  const indent = first?.[1]?.length ?? 0;
  const list: List = {
    type: "list",
    ordered: /\d/.test(first?.[2] ?? ""),
    items: [],
  };
  let i = start;
  while (i < lines.length) {
    const match = LIST_ITEM.exec(lines[i] ?? "");
    if (!match) break;
    const itemIndent = match[1]?.length ?? 0;
    if (itemIndent < indent) break;
    if (itemIndent > indent) {
      const last = list.items.at(-1);
      const [child, next] = parseList(lines, i);
      if (last) last.children = child;
      i = next;
      continue;
    }
    list.items.push({ content: parseInline(match[3] ?? ""), children: null });
    i++;
  }
  return [list, i];
}

export function parseMarkdown(source: string): Block[] {
  const lines = stripDevNotes(source).replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (line.trim() === "") {
      i++;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const content = parseInline(heading[2] ?? "");
      blocks.push({
        type: "heading",
        level: heading[1]?.length ?? 1,
        id: slugify(inlineText(content)),
        content,
      });
      i++;
      continue;
    }
    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      i++;
      continue;
    }
    if (line.startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? "").startsWith("```"))
        body.push(lines[i++] ?? "");
      i++; // closing fence
      blocks.push({ type: "code", text: body.join("\n") });
      continue;
    }
    if (line.startsWith(">")) {
      const body: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith(">"))
        body.push((lines[i++] ?? "").replace(/^>\s?/, ""));
      blocks.push({ type: "quote", children: parseMarkdown(body.join("\n")) });
      continue;
    }
    if (isTableRow(line) && isTableSeparator(lines[i + 1] ?? "")) {
      const header = splitRow(line);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i] ?? ""))
        rows.push(splitRow(lines[i++] ?? ""));
      blocks.push({ type: "table", header, rows });
      continue;
    }
    if (LIST_ITEM.test(line)) {
      const [list, next] = parseList(lines, i);
      blocks.push(list);
      i = next;
      continue;
    }
    // Paragraph: consecutive plain lines, joined with a space.
    // The first line always belongs to it (e.g. a lone table row).
    const body: string[] = [line.trim()];
    i++;
    while (i < lines.length) {
      const current = lines[i] ?? "";
      if (
        current.trim() === "" ||
        /^(#{1,6}\s|>|```)/.test(current) ||
        LIST_ITEM.test(current) ||
        isTableRow(current)
      )
        break;
      body.push(current.trim());
      i++;
    }
    blocks.push({ type: "paragraph", content: parseInline(body.join(" ")) });
  }
  return blocks;
}

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  inlineText,
  parseInline,
  parseMarkdown,
  slugify,
  stripDevNotes,
  type Block,
} from "../markdown";

describe("parseInline", () => {
  it("parses bold, italics, code and links", () => {
    expect(parseInline("a **b** *c* `d` [e](/f)")).toEqual([
      { type: "text", text: "a " },
      { type: "strong", children: [{ type: "text", text: "b" }] },
      { type: "text", text: " " },
      { type: "em", children: [{ type: "text", text: "c" }] },
      { type: "text", text: " " },
      { type: "code", text: "d" },
      { type: "text", text: " " },
      { type: "link", href: "/f", children: [{ type: "text", text: "e" }] },
    ]);
  });

  it("keeps a lone star as text", () => {
    expect(parseInline("2 * 3")).toEqual([{ type: "text", text: "2 * 3" }]);
  });
});

describe("slugify", () => {
  it("drops accents and punctuation", () => {
    expect(slugify("7. Points")).toBe("7-points");
    expect(slugify("Rôles maison (désactivés)")).toBe(
      "roles-maison-desactives",
    );
  });
});

describe("stripDevNotes", () => {
  it("removes developer-only blocks and comments", () => {
    expect(
      stripDevNotes("a\n<!-- dev -->\nsecret\n<!-- /dev -->\nb <!-- x -->\n"),
    ).toBe("a\nb ");
  });
});

describe("parseMarkdown", () => {
  it("parses headings with ids, paragraphs and rules", () => {
    expect(parseMarkdown("## 2. Salon\n\nune\nphrase\n\n---")).toEqual([
      {
        type: "heading",
        level: 2,
        id: "2-salon",
        content: [{ type: "text", text: "2. Salon" }],
      },
      { type: "paragraph", content: [{ type: "text", text: "une phrase" }] },
      { type: "rule" },
    ]);
  });

  it("parses tables", () => {
    const [table] = parseMarkdown("| A | B |\n|---|---|\n| 1 | **2** |");
    expect(table).toEqual({
      type: "table",
      header: [[{ type: "text", text: "A" }], [{ type: "text", text: "B" }]],
      rows: [
        [
          [{ type: "text", text: "1" }],
          [{ type: "strong", children: [{ type: "text", text: "2" }] }],
        ],
      ],
    });
  });

  it("parses ordered, unordered and nested lists", () => {
    const [list] = parseMarkdown("1. un\n2. deux\n  - sous\n3. trois");
    expect(list).toMatchObject({
      type: "list",
      ordered: true,
      items: [
        { children: null },
        { children: { ordered: false, items: [{ children: null }] } },
        { children: null },
      ],
    });
  });

  it("parses quotes with several paragraphs and code blocks", () => {
    const blocks = parseMarkdown("> a\n>\n> b\n\n```\nX → Y\n```");
    expect(blocks).toEqual([
      {
        type: "quote",
        children: [
          { type: "paragraph", content: [{ type: "text", text: "a" }] },
          { type: "paragraph", content: [{ type: "text", text: "b" }] },
        ],
      },
      { type: "code", text: "X → Y" },
    ]);
  });

  it("does not loop on a lone table row", () => {
    expect(parseMarkdown("| a |")).toHaveLength(1);
  });

  it("reads the real rules document, without the developer notes", () => {
    const source = readFileSync("docs/REGLES.md", "utf8");
    const blocks = parseMarkdown(source);
    const headings = blocks.filter(
      (b): b is Extract<Block, { type: "heading" }> => b.type === "heading",
    );
    expect(headings[0]?.level).toBe(1);
    expect(headings.map((h) => inlineText(h.content))).toContain("7. Points");
    expect(blocks.some((b) => b.type === "table")).toBe(true);
    expect(JSON.stringify(blocks)).not.toContain("src/lib");
  });
});

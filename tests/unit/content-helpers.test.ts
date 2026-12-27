// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  calculateReadingTime,
  countWords,
  deriveExcerpt,
  extractHeadings,
  markdownToPlainText,
} from "../../scripts/lib/content-pipeline";

describe("reading time and excerpts", () => {
  it("counts words, ignores punctuation, and keeps Persian ZWNJ words together", () => {
    expect(countWords("Hello, world! 2026.")).toBe(3);
    expect(countWords("می‌سازم و یاد می‌گیرم.")).toBe(4);
    expect(countWords("   ")).toBe(0);
  });

  it("calculates reading time with a one-minute minimum and ignores fenced code", () => {
    expect(calculateReadingTime("A short note.")).toBe(1);
    const longText = Array.from({ length: 450 }, (_, index) => "word" + index).join(" ");
    expect(calculateReadingTime(longText)).toBe(3);
    const codeBlock = "```ts\n" + Array.from({ length: 500 }, () => "code()").join(" ") + "\n```";
    expect(calculateReadingTime("Short text.\n\n" + codeBlock)).toBe(1);
    expect(calculateReadingTime(longText + " " + longText)).toBe(5);
  });

  it("derives a readable excerpt from body text or falls back to the description", () => {
    const excerpt = deriveExcerpt("Readable words ".repeat(30), "Fallback", 60);
    expect(excerpt.length).toBeLessThanOrEqual(60);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(deriveExcerpt("", "A clear description of the entry.")).toBe(
      "A clear description of the entry.",
    );
    expect(deriveExcerpt("## Heading\n\nShort body text for the summary.", "Fallback")).toBe(
      "Heading Short body text for the summary.",
    );
  });

  it("strips MDX syntax for plain text", () => {
    const source =
      'import X from "./x"\n## Heading\n\nA [link](https://example.com) and <Callout>note</Callout>.\n\n```js\nconst hidden = true;\n```\n\n- item';
    const plain = markdownToPlainText(source);
    expect(plain).not.toContain("import");
    expect(plain).not.toContain("hidden");
    expect(plain).not.toContain("Callout");
    expect(plain).toContain("Heading");
    expect(plain).toContain("link");
    expect(plain).toContain("item");
  });
});

describe("table of contents headings", () => {
  it("extracts H2 and H3 headings with unique GitHub-compatible slugs", () => {
    const body = [
      "## First section",
      "",
      "### Nested `code` & [links](https://example.com)",
      "",
      "```md",
      "## Not a heading",
      "```",
      "",
      "#### Ignored level four",
      "",
      "## First section",
      "",
      "## Another **bold** heading",
    ].join("\n");
    expect(extractHeadings(body)).toEqual([
      { id: "first-section", text: "First section", level: 2 },
      { id: "nested-code--links", text: "Nested code & links", level: 3 },
      { id: "first-section-1", text: "First section", level: 2 },
      { id: "another-bold-heading", text: "Another bold heading", level: 2 },
    ]);
  });

  it("returns an empty list when there are no subheadings", () => {
    expect(extractHeadings("Just a paragraph.")).toEqual([]);
  });
});

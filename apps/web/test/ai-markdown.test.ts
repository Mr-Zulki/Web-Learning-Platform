import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseAiMarkdown, parseInlineTokens } from "../src/lib/ai-markdown.js";

describe("AI markdown parser", () => {
  it("extracts fenced code blocks with language labels", () => {
    const input = [
      "Here is a quick example:",
      "```css",
      ".card {",
      "  display: flex;",
      "}",
      "```",
      "Try adding `gap: 1rem;` next."
    ].join("\n");

    const blocks = parseAiMarkdown(input);
    assert.equal(blocks.length, 3);
    assert.deepEqual(blocks[0], { type: "paragraph", text: "Here is a quick example:" });
    assert.deepEqual(blocks[1], {
      type: "code",
      language: "css",
      code: ".card {\n  display: flex;\n}"
    });
    assert.deepEqual(blocks[2], { type: "paragraph", text: "Try adding `gap: 1rem;` next." });
  });

  it("parses headings, bullet lists, and numbered lists", () => {
    const input = [
      "### Improvements",
      "- Use semantic `<main>`",
      "- Add `alt` text",
      "1. Check contrast",
      "2. Test mobile layout"
    ].join("\n");

    const blocks = parseAiMarkdown(input);
    assert.equal(blocks.length, 3);
    assert.deepEqual(blocks[0], { type: "heading", text: "Improvements" });
    assert.deepEqual(blocks[1], {
      type: "list",
      ordered: false,
      items: ["Use semantic `<main>`", "Add `alt` text"]
    });
    assert.deepEqual(blocks[2], {
      type: "list",
      ordered: true,
      items: ["Check contrast", "Test mobile layout"]
    });
  });

  it("tokenizes inline code and bold text without HTML injection", () => {
    const tokens = parseInlineTokens("Use **Flexbox** with `gap: 8px` and <script>alert(1)</script>");
    assert.deepEqual(tokens, [
      { type: "text", value: "Use " },
      { type: "strong", value: "Flexbox" },
      { type: "text", value: " with " },
      { type: "code", value: "gap: 8px" },
      { type: "text", value: " and <script>alert(1)</script>" }
    ]);
  });
});

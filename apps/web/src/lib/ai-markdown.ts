export type AiMarkdownBlock =
  | { type: "code"; language: string; code: string }
  | { type: "heading"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "paragraph"; text: string };

export type AiInlineToken =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "strong"; value: string };

const FENCE_OPEN_RE = /^```([A-Za-z0-9_+-]*)\s*$/;
const FENCE_CLOSE_RE = /^```\s*$/;
const HEADING_RE = /^#{1,4}\s+(.*)$/;
const UNORDERED_LIST_RE = /^[-*]\s+(.*)$/;
const ORDERED_LIST_RE = /^\d+\.\s+(.*)$/;

/**
 * Parses a subset of Markdown returned by CodeCraft Buddy into safe structured
 * blocks so React renders formatted code blocks without `dangerouslySetInnerHTML`.
 */
export function parseAiMarkdown(raw: string): AiMarkdownBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: AiMarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const fenceMatch = FENCE_OPEN_RE.exec(trimmed);
    if (fenceMatch) {
      const language = fenceMatch[1]?.toLowerCase() || "code";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE_CLOSE_RE.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", language, code: codeLines.join("\n") });
      continue;
    }

    const headingMatch = HEADING_RE.exec(trimmed);
    if (headingMatch) {
      blocks.push({ type: "heading", text: headingMatch[1].trim() });
      i += 1;
      continue;
    }

    if (UNORDERED_LIST_RE.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const match = UNORDERED_LIST_RE.exec(lines[i].trim());
        if (!match) break;
        items.push(match[1].trim());
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    if (ORDERED_LIST_RE.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const match = ORDERED_LIST_RE.exec(lines[i].trim());
        if (!match) break;
        items.push(match[1].trim());
        i += 1;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i];
      const currentTrimmed = current.trim();
      if (
        !currentTrimmed ||
        FENCE_OPEN_RE.test(currentTrimmed) ||
        HEADING_RE.test(currentTrimmed) ||
        UNORDERED_LIST_RE.test(currentTrimmed) ||
        ORDERED_LIST_RE.test(currentTrimmed)
      ) {
        break;
      }
      paraLines.push(current);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join("\n").trim() });
  }

  return blocks;
}

const INLINE_TOKEN_RE = /(`[^`]+`|\*\*[^*]+\*\*)/g;

/**
 * Splits a text line into plain text, inline code, and bold tokens.
 */
export function parseInlineTokens(text: string): AiInlineToken[] {
  const tokens: AiInlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, start) });
    }
    const raw = match[0];
    if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "strong", value: raw.slice(2, -2) });
    } else {
      tokens.push({ type: "text", value: raw });
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }

  return tokens;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const span = (className: string, value: string) =>
  `<span class="${className}">${escapeHtml(value)}</span>`;

function highlightAttributes(source: string): string {
  let out = "";
  let last = 0;
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'>]+)?/g;

  for (const match of source.matchAll(re)) {
    const index = match.index ?? 0;
    out += escapeHtml(source.slice(last, index));
    out += span("hl-attr", match[1]);
    if (match[2]) out += span("hl-punct", match[2]);
    if (match[3]) out += span("hl-string", match[3]);
    last = index + match[0].length;
  }
  out += escapeHtml(source.slice(last));
  return out;
}

export function highlightHtml(code: string): string {
  let out = "";
  let last = 0;
  const re = /<!--[\s\S]*?-->|<\/?[a-zA-Z][\w-]*(?:"[^"]*"|'[^']*'|[^>])*>/g;

  for (const match of code.matchAll(re)) {
    const token = match[0];
    const index = match.index ?? 0;
    out += escapeHtml(code.slice(last, index));

    if (token.startsWith("<!--")) {
      out += span("hl-comment", token);
    } else {
      const parts = token.match(/^(<\/?)([a-zA-Z][\w-]*)([\s\S]*?)(\/?>)$/);
      if (!parts) {
        out += escapeHtml(token);
      } else {
        out += span("hl-tag", parts[1] + parts[2]);
        out += highlightAttributes(parts[3]);
        out += span("hl-tag", parts[4]);
      }
    }

    last = index + token.length;
  }

  out += escapeHtml(code.slice(last));
  return out;
}

export function highlightCss(code: string): string {
  let out = "";
  let last = 0;
  const re =
    /(\/\*[\s\S]*?\*\/)|(@[\w-]+)|(#[0-9a-fA-F]{3,8}(?![-\w]))|("[^"]*"|'[^']*')|([a-zA-Z-]+)(?=\s*:)|(-?\d*\.?\d+(?:px|rem|em|%|vh|vw|vmin|vmax|fr|deg|ms|s|ch|ex)?\b)|([{}();,])|(\.[\w-]+|:[\w-]+)/g;

  for (const match of code.matchAll(re)) {
    const index = match.index ?? 0;
    const token = match[0];
    out += escapeHtml(code.slice(last, index));

    if (match[1]) out += span("hl-comment", token);
    else if (match[2]) out += span("hl-at", token);
    else if (match[3]) out += span("hl-color", token);
    else if (match[4]) out += span("hl-string", token);
    else if (match[5]) out += span("hl-prop", token);
    else if (match[6]) out += span("hl-num", token);
    else if (match[7]) out += span("hl-punct", token);
    else if (match[8]) out += span("hl-selector", token);
    else out += escapeHtml(token);

    last = index + token.length;
  }

  out += escapeHtml(code.slice(last));
  return out;
}

export function highlightJs(code: string): string {
  let out = "";
  let last = 0;
  const re =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(const|let|var|function|return|if|else|for|while|of|in|new|class|extends|async|await|try|catch|finally|throw|typeof|instanceof|switch|case|break|continue|do|import|export|from|this)\b|\b(true|false|null|undefined)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\s*\()|([{}()\[\];,.])|([=+\-*/%<>!&|?:]+)/g;

  for (const match of code.matchAll(re)) {
    const index = match.index ?? 0;
    const token = match[0];
    out += escapeHtml(code.slice(last, index));

    if (match[1]) out += span("hl-comment", token);
    else if (match[2]) out += span("hl-string", token);
    else if (match[3]) out += span("hl-keyword", token);
    else if (match[4]) out += span("hl-at", token);
    else if (match[5]) out += span("hl-num", token);
    else if (match[6]) out += span("hl-fn", token);
    else if (match[7]) out += span("hl-punct", token);
    else out += span("hl-prop", token);

    last = index + token.length;
  }

  out += escapeHtml(code.slice(last));
  return out;
}

export function highlight(code: string, language: "html" | "css" | "js"): string {
  if (language === "html") return highlightHtml(code);
  return language === "css" ? highlightCss(code) : highlightJs(code);
}

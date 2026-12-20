import { useState } from "react";
import { parseAiMarkdown, parseInlineTokens } from "../lib/ai-markdown";
import { Icon } from "./ui";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function InlineText({ text }: { text: string }) {
  const tokens = parseInlineTokens(text);
  return (
    <>
      {tokens.map((token, idx) => {
        if (token.type === "code") {
          return (
            <code
              key={idx}
              className="rounded-md border border-outline-variant/40 bg-surface-container px-1.5 py-0.5 font-mono text-[12px] text-primary dark:border-[#303a5a] dark:bg-[#131722] dark:text-[#9ecbff]"
            >
              {token.value}
            </code>
          );
        }
        if (token.type === "strong") {
          return (
            <strong key={idx} className="font-semibold text-on-surface dark:text-white">
              {token.value}
            </strong>
          );
        }
        return <span key={idx}>{token.value}</span>;
      })}
    </>
  );
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyText(code);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-[#252d4a] bg-[#131722] text-[#e5ebf8] shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-[#252d4a] bg-[#0d101c] px-3 py-1.5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#93c5fd]">
          {language}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={`Copy ${language} code`}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-jakarta text-[10px] font-semibold text-[#c5c5d3] transition-colors hover:bg-[#1b2236] hover:text-white"
        >
          <Icon name={copied ? "check" : "content_copy"} className="text-[12px]" />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[12px] leading-relaxed text-[#e5ebf8] scrollbar-thin">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function AiMessageContent({ content }: { content: string }) {
  const blocks = parseAiMarkdown(content);

  return (
    <div className="space-y-2 break-words text-body-sm leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === "code") {
          return <CodeBlock key={index} language={block.language} code={block.code} />;
        }

        if (block.type === "heading") {
          return (
            <p
              key={index}
              className="pt-1 font-jakarta text-[13px] font-bold text-primary dark:text-[#b7c4ff]"
            >
              <InlineText text={block.text} />
            </p>
          );
        }

        if (block.type === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag
              key={index}
              className={`space-y-1 pl-4 ${block.ordered ? "list-decimal" : "list-disc"}`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <InlineText text={item} />
                </li>
              ))}
            </Tag>
          );
        }

        return (
          <p key={index} className="whitespace-pre-wrap">
            <InlineText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

export { copyText };

"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

// XSS Sanitizer: Escape raw HTML tags
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Safe URL validator for links
function sanitizeUrl(url: string): string {
  const trimmed = url.trim().toLowerCase();
  if (
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("vbscript:")
  ) {
    return "#";
  }
  return url.trim();
}

// Simple syntax tokenization for code blocks
function highlightCode(code: string, language: string): React.ReactNode {
  const lang = (language || "").toLowerCase().trim();
  const lines = code.split("\n");

  const keywords = new Set([
    "const", "let", "var", "function", "return", "if", "else", "for", "while",
    "switch", "case", "break", "continue", "default", "import", "export",
    "from", "class", "extends", "super", "this", "new", "try", "catch",
    "finally", "throw", "async", "await", "yield", "type", "interface",
    "enum", "implements", "public", "private", "protected", "readonly",
    "def", "class", "lambda", "elif", "except", "SELECT", "FROM", "WHERE",
    "INSERT", "UPDATE", "DELETE", "JOIN", "GROUP", "BY", "ORDER"
  ]);

  return lines.map((line, lineIdx) => {
    // If it's a comment
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("/*")) {
      return (
        <div key={lineIdx} className="table-row">
          <span className="table-cell pr-4 text-xs select-none text-muted-foreground/40 text-right">
            {lineIdx + 1}
          </span>
          <span className="table-cell text-emerald-400/80 italic">{line}</span>
        </div>
      );
    }

    // Tokenize line by words, strings, and operators
    const tokens: React.ReactNode[] = [];
    const regex = /(".*?"|'.*?'|`.*?`|\b\w+\b|[^\s\w]+|\s+)/g;
    let match;
    let keyIdx = 0;

    while ((match = regex.exec(line)) !== null) {
      const token = match[0];
      const k = `${lineIdx}-${keyIdx++}`;

      if (
        (token.startsWith('"') && token.endsWith('"')) ||
        (token.startsWith("'") && token.endsWith("'")) ||
        (token.startsWith("`") && token.endsWith("`"))
      ) {
        tokens.push(
          <span key={k} className="text-amber-300">
            {token}
          </span>
        );
      } else if (keywords.has(token)) {
        tokens.push(
          <span key={k} className="text-purple-400 font-semibold">
            {token}
          </span>
        );
      } else if (!isNaN(Number(token)) && token.trim() !== "") {
        tokens.push(
          <span key={k} className="text-cyan-300">
            {token}
          </span>
        );
      } else if (["true", "false", "null", "undefined", "None"].includes(token)) {
        tokens.push(
          <span key={k} className="text-rose-400 font-medium">
            {token}
          </span>
        );
      } else {
        tokens.push(<span key={k}>{token}</span>);
      }
    }

    return (
      <div key={lineIdx} className="table-row">
        <span className="table-cell pr-4 text-xs select-none text-muted-foreground/40 text-right font-mono">
          {lineIdx + 1}
        </span>
        <span className="table-cell font-mono">{tokens.length > 0 ? tokens : "\u00A0"}</span>
      </div>
    );
  });
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="relative my-4 rounded-xl border border-border/80 bg-zinc-950 dark:bg-zinc-950 overflow-hidden text-zinc-100 shadow-md">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/40 bg-zinc-900/80 text-xs text-zinc-400 font-mono">
        <span className="uppercase tracking-wider font-semibold text-primary">
          {language || "code"}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs transition-colors"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto text-xs leading-relaxed table w-full">
        {highlightCode(code, language)}
      </div>
    </div>
  );
}

// Inline formatting parser: **bold**, *italic*, `code`, ~~strike~~, [link](url)
function parseInline(text: string): React.ReactNode[] {
  const elements: React.ReactNode[] = [];
  // Tokenize regex for links, inline code, bold, italic, strike
  const regex = /(\[.*?\]\(.*?\)|\*\*.*?\*\*|\*.*?\*|`.*?`|~~.*?~~)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      elements.push(text.substring(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inline-${idx++}`;

    if (token.startsWith("[") && token.includes("](")) {
      const linkMatch = token.match(/\[(.*?)\]\((.*?)\)/);
      if (linkMatch) {
        const linkText = linkMatch[1];
        const linkUrl = sanitizeUrl(linkMatch[2]);
        elements.push(
          <a
            key={key}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline hover:text-primary/80 font-medium"
          >
            {linkText}
          </a>
        );
      } else {
        elements.push(token);
      }
    } else if (token.startsWith("`") && token.endsWith("`")) {
      elements.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-muted font-mono text-xs text-primary font-semibold border border-border/50"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      elements.push(
        <strong key={key} className="font-bold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      elements.push(
        <em key={key} className="italic text-foreground">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      elements.push(
        <del key={key} className="line-through text-muted-foreground">
          {token.slice(2, -2)}
        </del>
      );
    } else {
      elements.push(token);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    elements.push(text.substring(lastIndex));
  }

  return elements;
}

export function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  if (!content) {
    return <div className="text-muted-foreground text-sm italic">No content provided.</div>;
  }

  const lines = content.split("\n");
  const nodes: React.ReactNode[] = [];

  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLanguage = "";

  let inTable = false;
  let tableHeader: string[] = [];
  let tableRows: string[][] = [];

  let inList = false;
  let listItems: React.ReactNode[] = [];
  let listType: "ul" | "ol" = "ul";

  const flushTable = (k: number) => {
    if (inTable) {
      nodes.push(
        <div key={`table-${k}`} className="my-4 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-muted/70 text-foreground font-semibold border-b border-border">
              <tr>
                {tableHeader.map((h, i) => (
                  <th key={i} className="px-3 py-2 border-r border-border last:border-r-0">
                    {parseInline(h.trim())}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {tableRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/30">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 border-r border-border last:border-r-0">
                      {parseInline(cell.trim())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      inTable = false;
      tableHeader = [];
      tableRows = [];
    }
  };

  const flushList = (k: number) => {
    if (inList) {
      if (listType === "ul") {
        nodes.push(
          <ul key={`ul-${k}`} className="my-3 ml-6 list-disc space-y-1 text-sm text-foreground">
            {listItems}
          </ul>
        );
      } else {
        nodes.push(
          <ol key={`ol-${k}`} className="my-3 ml-6 list-decimal space-y-1 text-sm text-foreground">
            {listItems}
          </ol>
        );
      }
      inList = false;
      listItems = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // Fenced Code Block start/end
    if (rawLine.trim().startsWith("```")) {
      if (inCodeBlock) {
        // Closing code block
        nodes.push(
          <CodeBlock
            key={`code-${i}`}
            code={codeBuffer.join("\n")}
            language={codeLanguage}
          />
        );
        inCodeBlock = false;
        codeBuffer = [];
        codeLanguage = "";
      } else {
        flushTable(i);
        flushList(i);
        inCodeBlock = true;
        codeLanguage = rawLine.trim().replace(/^```/, "").trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(rawLine);
      continue;
    }

    const trimmed = rawLine.trim();

    // Table detection: starts with | and ends with |
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      flushList(i);
      const cells = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());

      // Is it a separator line? |---|---|
      const isSeparator = cells.every((c) => /^:?-+:?$/.test(c));
      if (isSeparator) {
        continue;
      }

      if (!inTable) {
        inTable = true;
        tableHeader = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      flushTable(i);
    }

    // List detection
    const isUl = trimmed.startsWith("- ") || trimmed.startsWith("* ");
    const isOl = /^\d+\.\s/.test(trimmed);

    if (isUl || isOl) {
      const currentListType = isUl ? "ul" : "ol";
      if (!inList || listType !== currentListType) {
        flushList(i);
        inList = true;
        listType = currentListType;
      }

      let contentStr = isUl ? trimmed.substring(2) : trimmed.replace(/^\d+\.\s/, "");

      // Check for checklist: - [ ] or - [x]
      if (isUl && (contentStr.startsWith("[ ] ") || contentStr.startsWith("[x] ") || contentStr.startsWith("[X] "))) {
        const checked = contentStr.startsWith("[x] ") || contentStr.startsWith("[X] ");
        const checkText = contentStr.substring(4);
        listItems.push(
          <li key={`item-${i}`} className="flex items-center gap-2 list-none -ml-4">
            <input
              type="checkbox"
              readOnly
              checked={checked}
              className="rounded border-border text-primary pointer-events-none"
            />
            <span className={checked ? "line-through text-muted-foreground" : "text-foreground"}>
              {parseInline(checkText)}
            </span>
          </li>
        );
      } else {
        listItems.push(<li key={`item-${i}`}>{parseInline(contentStr)}</li>);
      }
      continue;
    } else if (inList) {
      flushList(i);
    }

    // Empty line
    if (!trimmed) {
      continue;
    }

    // Headings
    if (trimmed.startsWith("# ")) {
      nodes.push(
        <h1 key={`h1-${i}`} className="mt-6 mb-3 text-2xl font-bold tracking-tight text-foreground border-b border-border/60 pb-2">
          {parseInline(trimmed.substring(2))}
        </h1>
      );
      continue;
    }
    if (trimmed.startsWith("## ")) {
      nodes.push(
        <h2 key={`h2-${i}`} className="mt-5 mb-2.5 text-xl font-bold tracking-tight text-foreground">
          {parseInline(trimmed.substring(3))}
        </h2>
      );
      continue;
    }
    if (trimmed.startsWith("### ")) {
      nodes.push(
        <h3 key={`h3-${i}`} className="mt-4 mb-2 text-lg font-semibold text-foreground">
          {parseInline(trimmed.substring(4))}
        </h3>
      );
      continue;
    }
    if (trimmed.startsWith("#### ")) {
      nodes.push(
        <h4 key={`h4-${i}`} className="mt-3 mb-1.5 text-base font-semibold text-foreground">
          {parseInline(trimmed.substring(5))}
        </h4>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-3 pl-4 border-l-4 border-primary/60 italic text-muted-foreground bg-muted/20 py-1 rounded-r-md text-sm"
        >
          {parseInline(trimmed.substring(2))}
        </blockquote>
      );
      continue;
    }

    // Horizontal Rule
    if (/^(\*\*\*|---|___)$/.test(trimmed)) {
      nodes.push(<hr key={`hr-${i}`} className="my-6 border-border" />);
      continue;
    }

    // Paragraph
    nodes.push(
      <p key={`p-${i}`} className="my-2.5 text-sm leading-relaxed text-foreground/90">
        {parseInline(trimmed)}
      </p>
    );
  }

  // Flush remaining buffers
  if (inCodeBlock) {
    nodes.push(
      <CodeBlock
        key="code-last"
        code={codeBuffer.join("\n")}
        language={codeLanguage}
      />
    );
  }
  flushTable(lines.length);
  flushList(lines.length);

  return <div className={`markdown-content space-y-1 ${className}`}>{nodes}</div>;
}

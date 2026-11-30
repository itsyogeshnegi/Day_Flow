"use client";

import React, { useState, useRef } from "react";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Code,
  FileCode,
  List,
  ListOrdered,
  Quote,
  Table as TableIcon,
  Link as LinkIcon,
  Eye,
  Edit3,
  Columns,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface MarkdownEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  minHeight?: string;
  isDirty?: boolean;
}

type EditorViewMode = "write" | "preview" | "split";

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Write notes in Markdown...",
  minHeight = "min-h-[280px]",
  isDirty = false,
}: MarkdownEditorProps) {
  const [viewMode, setViewMode] = useState<EditorViewMode>("split");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertText = (before: string, after: string = "", defaultText: string = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end) || defaultText;

    const newText =
      value.substring(0, start) +
      before +
      selectedText +
      after +
      value.substring(end);

    onChange(newText);

    // Reposition cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + selectedText.length
      );
    }, 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      insertText("  ", "");
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-border/80 bg-background overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-primary/20">
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 p-2 bg-muted/40 border-b border-border/70 text-muted-foreground">
        <div className="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("**", "**", "bold text")}
            className="h-8 w-8 p-0"
            title="Bold (**text**)"
          >
            <Bold className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("*", "*", "italic text")}
            className="h-8 w-8 p-0"
            title="Italic (*text*)"
          >
            <Italic className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("~~", "~~", "strikethrough")}
            className="h-8 w-8 p-0"
            title="Strikethrough"
          >
            <Strikethrough className="h-4 w-4" />
          </Button>

          <div className="w-[1px] h-5 bg-border/70 mx-1" />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("# ", "\n", "Heading 1")}
            className="h-8 w-8 p-0"
            title="Heading 1"
          >
            <Heading1 className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("## ", "\n", "Heading 2")}
            className="h-8 w-8 p-0"
            title="Heading 2"
          >
            <Heading2 className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("### ", "\n", "Heading 3")}
            className="h-8 w-8 p-0"
            title="Heading 3"
          >
            <Heading3 className="h-4 w-4" />
          </Button>

          <div className="w-[1px] h-5 bg-border/70 mx-1" />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("`", "`", "code")}
            className="h-8 w-8 p-0"
            title="Inline Code (`code`)"
          >
            <Code className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("```typescript\n", "\n```\n", "// write code here")}
            className="h-8 w-8 p-0"
            title="Code Block"
          >
            <FileCode className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("[", "](https://example.com)", "link title")}
            className="h-8 w-8 p-0"
            title="Link"
          >
            <LinkIcon className="h-4 w-4" />
          </Button>

          <div className="w-[1px] h-5 bg-border/70 mx-1" />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("- ", "\n", "List item")}
            className="h-8 w-8 p-0"
            title="Bullet List"
          >
            <List className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("1. ", "\n", "Numbered item")}
            className="h-8 w-8 p-0"
            title="Numbered List"
          >
            <ListOrdered className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => insertText("> ", "\n", "Quote")}
            className="h-8 w-8 p-0"
            title="Blockquote"
          >
            <Quote className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              insertText(
                "\n| Feature | Description |\n|---|---|\n| Item 1 | Value 1 |\n",
                ""
              )
            }
            className="h-8 w-8 p-0"
            title="Table"
          >
            <TableIcon className="h-4 w-4" />
          </Button>
        </div>

        {/* View Mode Toggle & Status */}
        <div className="flex items-center gap-1.5 ml-auto">
          {isDirty && (
            <span className="flex items-center gap-1 text-[11px] text-amber-500 font-medium mr-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Unsaved changes
            </span>
          )}

          <div className="flex items-center bg-background rounded-lg border border-border p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("write")}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
                viewMode === "write"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Edit3 className="h-3 w-3" />
              Write
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
                viewMode === "split"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Columns className="h-3 w-3" />
              Split
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
                viewMode === "preview"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="h-3 w-3" />
              Preview
            </button>
          </div>
        </div>
      </div>

      {/* Editor & Preview Area */}
      <div className={`grid ${viewMode === "split" ? "grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border" : "grid-cols-1"}`}>
        {(viewMode === "write" || viewMode === "split") && (
          <div className="relative p-2">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className={`w-full ${minHeight} p-3 font-mono text-sm leading-relaxed bg-transparent text-foreground placeholder:text-muted-foreground/60 border-0 focus:outline-none focus:ring-0 resize-y`}
            />
          </div>
        )}

        {(viewMode === "preview" || viewMode === "split") && (
          <div className={`p-4 ${minHeight} overflow-y-auto bg-muted/10`}>
            {value.trim() ? (
              <MarkdownRenderer content={value} />
            ) : (
              <div className="text-muted-foreground/60 text-xs italic">
                Markdown live preview will appear here...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

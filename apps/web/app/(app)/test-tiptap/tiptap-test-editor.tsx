"use client";

import { useState } from "react";
import { TiptapMarkdownEditor } from "@/components/ui/tiptap/markdown-editor";

export function TiptapTestEditor() {
  const [content, setContent] = useState("");

  return (
    <main className="bg-background mx-auto min-h-dvh max-w-2xl space-y-4 p-8">
      <h1
        className="text-2xl font-semibold text-balance"
        data-testid="page-title"
      >
        Tiptap editor test page
      </h1>

      <div className="rounded-lg border p-4" data-testid="editor-container">
        <TiptapMarkdownEditor
          onChange={setContent}
          placeholder="Type / for commands…"
          value={content}
        />
      </div>

      <section className="bg-muted/30 rounded-lg border p-4">
        <h2 className="mb-2 text-sm font-medium">Markdown output</h2>
        <pre
          className="font-mono text-xs whitespace-pre-wrap"
          data-testid="markdown-output"
        >
          {content || "(empty)"}
        </pre>
      </section>
    </main>
  );
}

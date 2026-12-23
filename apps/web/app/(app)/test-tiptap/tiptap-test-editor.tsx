"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { TiptapMarkdownEditor } from "@/components/ui/tiptap/markdown-editor";

export function TiptapTestEditor() {
  const [content, setContent] = useState("");

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 p-8">
      <Heading data-testid="page-title" level={1}>
        Tiptap editor test page
      </Heading>
      <div className="rounded-lg border p-4" data-testid="editor-container">
        <TiptapMarkdownEditor
          aria-label="Text"
          onChange={setContent}
          placeholder="Type / for commands…"
          value={content}
        />
      </div>
      <section className="bg-well flex flex-col gap-2 rounded-lg p-4">
        <Heading level={2} size="heading-4">
          Markdown output
        </Heading>
        <Text
          as="p"
          className="whitespace-pre-wrap"
          data-testid="markdown-output"
          mono
          size="caption"
        >
          {content || "(empty)"}
        </Text>
      </section>
    </main>
  );
}

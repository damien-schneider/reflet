"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Check, Copy, WarningCircle } from "@phosphor-icons/react";
import { pageMarkdown } from "@/components/docs/page/page-markdown";
import { DOCS_ARTICLE_ID } from "@/components/docs/shell/docs-landmarks";
import type { CopyState } from "@/hooks/use-copy-feedback";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";

const LABELS: Record<CopyState, string> = {
  copied: "Copied",
  failed: "Couldn’t copy",
  idle: "Copy page",
};

const ICONS: Record<CopyState, typeof Copy> = {
  copied: Check,
  failed: WarningCircle,
  idle: Copy,
};

/** The page as Markdown, to paste into a coding agent. */
export function CopyPageButton() {
  const { copy, state } = useCopyFeedback();
  const Icon = ICONS[state];

  const handleCopy = async () => {
    const article = document.getElementById(DOCS_ARTICLE_ID);
    if (!article) {
      return;
    }
    try {
      await copy(pageMarkdown(article, window.location.href));
    } catch {
      // The button says that it could not copy.
    }
  };

  return (
    <div data-copy="skip">
      <Button
        aria-description="As Markdown, for your coding agent"
        onClick={handleCopy}
        variant="surface"
      >
        <Icon aria-hidden="true" />
        <span aria-live="polite">{LABELS[state]}</span>
      </Button>
    </div>
  );
}

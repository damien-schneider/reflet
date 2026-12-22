"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { MagnifyingGlass } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";

/** Loaded with the first search, so reading a page stays light. */
const DocsSearchDialog = dynamic(async () => {
  const { DocsSearchDialog: Dialog } = await import(
    "@/components/docs/search/docs-search-dialog"
  );
  return Dialog;
});

export function DocsSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const modifier = useModifierKeyLabel();

  const open = () => {
    setWasOpened(true);
    setIsOpen(true);
  };
  useKeyboardShortcuts({ "/": open, "meta+k": open });

  return (
    <>
      <button
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K /"
        className="bg-well hover:bg-pill focus-visible:outline-ring ease-standard hidden h-8.5 w-90 max-w-full min-w-0 items-center gap-2 rounded-md px-3 text-start transition-colors duration-(--duration-fast) focus-visible:outline-2 md:flex"
        onClick={open}
        type="button"
      >
        <MagnifyingGlass
          aria-hidden="true"
          className="text-muted-foreground size-3.5 shrink-0"
        />
        <Text className="min-w-0 flex-1 truncate" size="label" tone="muted">
          Search the docs
        </Text>
        <Text
          aria-hidden="true"
          className="pointer-coarse:hidden"
          size="label"
          tone="muted"
        >
          {modifier === "⌘" ? "⌘K" : `${modifier} K`}
        </Text>
      </button>
      <Button
        aria-label="Search the docs"
        className="md:hidden"
        iconOnly
        onClick={open}
        size="lg"
        variant="ghost"
      >
        <MagnifyingGlass aria-hidden="true" />
      </Button>
      {wasOpened ? (
        <DocsSearchDialog isOpen={isOpen} onOpenChange={setIsOpen} />
      ) : null}
    </>
  );
}

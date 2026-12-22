"use client";

import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ctrl-ui/react/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { findDocs } from "@/components/docs/search/find-docs";
import { SearchFoot } from "@/features/command-palette/components/search-foot";

const PANEL_KNOBS =
  "[--cui-popup-item-highlight-background:var(--selected)] [--cui-popup-item-padding-block:0.5rem] [--cui-popup-item-padding-inline:0.75rem] [--cui-popup-item-radius:0.75rem] [--cui-popup-list-max-height:min(60dvh,30rem)] pointer-coarse:[--cui-popup-item-min-height:2.75rem]";

/** Starts empty each time the dialog opens. */
function DocsSearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const hits = findDocs(query);

  const open = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <Command
      chrome="embedded"
      className={`flex max-h-[inherit] min-h-0 flex-col ${PANEL_KNOBS}`}
      data-slot="dialog-root"
      label="Search the docs"
      loop
      shouldFilter={false}
    >
      <CommandInput
        aria-label="Search the docs"
        onValueChange={setQuery}
        placeholder="Search the docs"
        value={query}
      />
      <CommandList aria-label="Results">
        {hits.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <Text as="p" tone="muted">
              Nothing found for “{query.trim()}”. Try a method, an endpoint or a
              shorter word.
            </Text>
          </div>
        ) : (
          hits.map(({ href, place, title }) => (
            <CommandItem
              className="cursor-pointer justify-between gap-4"
              key={href}
              onSelect={() => open(href)}
              value={href}
            >
              <Text as="span" className="truncate" weight="medium">
                {title}
              </Text>
              <Text as="span" className="shrink-0" size="label" tone="muted">
                {place}
              </Text>
            </CommandItem>
          ))
        )}
      </CommandList>
      <SearchFoot hint={null} verb={hits.length > 0 ? "Open" : undefined} />
    </Command>
  );
}

interface DocsSearchDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function DocsSearchDialog({
  isOpen,
  onOpenChange,
}: DocsSearchDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={isOpen}>
      <DialogContent
        className="top-28 max-h-[calc(100dvh-9rem)] overflow-hidden max-sm:top-3 max-sm:max-h-[calc(100dvh-1.5rem)]"
        showCloseButton={false}
        style={{ "--cui-popup-dialog-max-inline-size": "36rem" }}
      >
        <DialogTitle className="sr-only">Search the docs</DialogTitle>
        <DialogDescription className="sr-only">
          Find a page, a method, an endpoint or a command
        </DialogDescription>
        <DocsSearchPanel onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

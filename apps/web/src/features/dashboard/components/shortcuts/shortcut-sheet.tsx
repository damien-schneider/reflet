"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { useAtom, useAtomValue } from "jotai";
import { useRef } from "react";
import { ShortcutList } from "@/features/dashboard/components/shortcuts/shortcut-list";
import { SingleKeySwitch } from "@/features/dashboard/components/shortcuts/single-key-switch";
import { useGoKeys } from "@/features/dashboard/hooks/use-go-keys";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { shortcutGroups } from "@/features/dashboard/lib/navigation/shortcut-groups";
import { useDeparture } from "@/hooks/use-departure";
import { useFocusReturn } from "@/hooks/use-focus-return";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";
import { shortcutSheetOpenAtom } from "@/store/dashboard-atoms";
import { pageShortcutsAtom } from "@/store/page-shortcuts";

interface ShortcutSheetProps {
  sections: readonly Section[];
}

/** "?" anywhere: every key, with those of the open page first. */
export function ShortcutSheet({ sections }: ShortcutSheetProps) {
  const [isOpen, setIsOpen] = useAtom(shortcutSheetOpenAtom);
  useDeparture(isOpen, () => setIsOpen(false));
  useFocusReturn(isOpen);
  const pageGroups = useAtomValue(pageShortcutsAtom);
  const modifier = useModifierKeyLabel();
  const listRef = useRef<HTMLDivElement>(null);
  useGoKeys(sections);

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogContent
        // A list to read and to scroll. The first control only turns it off.
        initialFocus={listRef}
        style={{ "--cui-popup-dialog-max-inline-size": "42rem" }}
      >
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            They work while you are not typing.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[70dvh]">
          <div
            className="gap-10 outline-none sm:columns-2"
            ref={listRef}
            tabIndex={-1}
          >
            {shortcutGroups(pageGroups, sections, modifier).map((group) => (
              <ShortcutList key={group.title} {...group} />
            ))}
          </div>
        </DialogBody>
        <DialogFooter>
          <SingleKeySwitch modifier={modifier} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

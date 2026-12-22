"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { useAtom, useAtomValue } from "jotai";
import { ShortcutList } from "@/features/dashboard/components/shortcuts/shortcut-list";
import { useGoKeys } from "@/features/dashboard/hooks/use-go-keys";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { shortcutGroups } from "@/features/dashboard/lib/navigation/shortcut-groups";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";
import { shortcutSheetOpenAtom } from "@/store/dashboard-atoms";
import { pageShortcutsAtom } from "@/store/page-shortcuts";

interface ShortcutSheetProps {
  sections: readonly Section[];
}

/** "?" anywhere: every key, with those of the open page first. */
export function ShortcutSheet({ sections }: ShortcutSheetProps) {
  const [isOpen, setIsOpen] = useAtom(shortcutSheetOpenAtom);
  const pageGroups = useAtomValue(pageShortcutsAtom);
  const modifier = useModifierKeyLabel();
  useGoKeys(sections);

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogContent style={{ "--cui-popup-dialog-max-inline-size": "42rem" }}>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            They work while you are not typing.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[70dvh]">
          <div className="gap-10 sm:columns-2">
            {shortcutGroups(pageGroups, sections, modifier).map((group) => (
              <ShortcutList key={group.title} {...group} />
            ))}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@ctrl-ui/react/ui/drawer";
import { List } from "@phosphor-icons/react";
import { useState } from "react";
import { DocsMenu } from "@/components/docs/shell/docs-menu";

/** The menu where a screen has no room for it. */
export function DocsMenuDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Drawer onOpenChange={setIsOpen} open={isOpen}>
      <DrawerTrigger
        render={
          <Button
            aria-label="Open the menu"
            className="-me-3 lg:hidden"
            iconOnly
            size="lg"
            variant="ghost"
          />
        }
      >
        <List aria-hidden="true" />
      </DrawerTrigger>
      <DrawerContent data-scale="portal">
        <DrawerHeader>
          <DrawerTitle>Documentation</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <DocsMenu onNavigate={() => setIsOpen(false)} />
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

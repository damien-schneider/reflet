"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@ctrl-ui/react/ui/drawer";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ListIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import type { PortalNavItem } from "@/features/portal/shell/nav/use-portal-nav";

/** The pages of the portal on a phone, as big as a thumb. */
export function PortalMenu({
  items,
  name,
}: {
  items: readonly PortalNavItem[];
  name: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Drawer onOpenChange={setIsOpen} open={isOpen}>
      <DrawerTrigger
        render={
          <Button
            aria-label="Menu"
            className="-mr-2.5 [--cui-button-icon:1.375rem] md:hidden"
            iconOnly
            size="lg"
            variant="ghost"
          />
        }
      >
        <ListIcon aria-hidden="true" />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{name}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Pages of this portal
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <nav aria-label={`${name} pages`} data-scale="portal">
            <ul className="flex flex-col">
              {items.map((item) => (
                <li key={item.section}>
                  <Link
                    aria-current={item.isCurrent ? "page" : undefined}
                    className={cn(
                      "-mx-3 flex min-h-12 items-center rounded-lg px-3",
                      item.isCurrent ? "bg-selected" : "text-muted-foreground"
                    )}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                  >
                    <Text as="span" size="body-lg" weight="medium">
                      {item.label}
                    </Text>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@ctrl-ui/react/ui/drawer";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, List } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  GITHUB_URL,
  NAVIGATION_LINKS,
  START_HREF,
} from "@/components/marketing/site-links";
import { isCurrentPath } from "@/components/marketing/site-nav-links";

const LINK_CLASS =
  "hover:bg-hover focus-visible:outline-ring aria-[current=page]:bg-selected flex min-h-12 items-center justify-between rounded-lg px-3 focus-visible:outline-2";

export function SiteMobileMenu() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <Drawer onOpenChange={setIsOpen} open={isOpen}>
      <DrawerTrigger
        render={
          <Button
            aria-label="Open the menu"
            className="-mr-3 lg:hidden"
            iconOnly
            size="lg"
            variant="ghost"
          />
        }
      >
        <List aria-hidden />
      </DrawerTrigger>
      <DrawerContent data-scale="marketing">
        <DrawerHeader>
          <DrawerTitle>Menu</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <nav aria-label="Menu" className="flex flex-col">
            {NAVIGATION_LINKS.map((link) => (
              <Link
                aria-current={
                  isCurrentPath(pathname, link.href) ? "page" : undefined
                }
                className={LINK_CLASS}
                href={link.href}
                key={link.href}
                onClick={close}
              >
                <Text size="heading-3">{link.label}</Text>
              </Link>
            ))}
            <a
              className={LINK_CLASS}
              href={GITHUB_URL}
              rel="noopener"
              target="_blank"
            >
              <Text size="heading-3">GitHub</Text>
              <ArrowUpRight aria-hidden className="text-muted-foreground" />
            </a>
          </nav>
        </DrawerBody>
        <DrawerFooter className="grid grid-cols-2 gap-2">
          <ButtonLink
            onClick={close}
            render={<Link href={START_HREF} />}
            size="lg"
            variant="surface"
          >
            Sign in
          </ButtonLink>
          <ButtonLink
            onClick={close}
            render={<Link href={START_HREF} />}
            size="lg"
            tone="primary"
            variant="solid"
          >
            Start for free
          </ButtonLink>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

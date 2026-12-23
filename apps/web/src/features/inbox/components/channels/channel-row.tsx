import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import { ArrowUpRightIcon, CaretRightIcon } from "@phosphor-icons/react";
import Link from "next/link";

export interface Channel {
  /** One line: whether it works, and what it brings. */
  detail: string;
  href: string;
  Icon: Icon;
  isExternal?: boolean;
  title: string;
}

/** One way to write to you. The whole row leads to where it is set up. */
export function ChannelRow({
  detail,
  href,
  Icon: ChannelIcon,
  isExternal = false,
  title,
}: Channel) {
  const Arrow = isExternal ? ArrowUpRightIcon : CaretRightIcon;
  return (
    <Link
      className="group/channel hover:bg-hover flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors duration-(--duration-fast)"
      href={href}
      rel={isExternal ? "noopener" : undefined}
      target={isExternal ? "_blank" : undefined}
    >
      <ChannelIcon
        aria-hidden="true"
        className="text-muted-foreground mt-0.5 size-4 shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <Text as="span" weight="medium">
          {title}
        </Text>
        <Text as="span" className="break-words" size="label" tone="muted">
          {detail}
        </Text>
      </span>
      <Arrow
        aria-hidden="true"
        className="text-muted-foreground mt-1 size-3.5 shrink-0"
      />
    </Link>
  );
}

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { CommandRow } from "@/components/developer/command-row";
import type { PageLinkTarget } from "@/features/marketing/page/page-link";
import { PageLink } from "@/features/marketing/page/page-link";

export interface GroupItemCopy {
  /** One line to run in a terminal. */
  command?: string;
  /** Kept when the title changes, so links to it keep working. */
  id: string;
  link?: PageLinkTarget;
  /** Said next to the title when it is not there yet: "Planned". */
  state?: string;
  text: string;
  title: string;
}

interface GroupItemProps {
  copy: GroupItemCopy;
  mark?: ReactNode;
}

export function GroupItem({ copy, mark }: GroupItemProps) {
  const { command, id, link, state, text, title } = copy;
  return (
    <li className="flex scroll-mt-24 flex-col gap-2.5" id={id}>
      <div className="flex min-h-7 items-center gap-2.5">
        {mark ? (
          <span
            aria-hidden="true"
            className="bg-well grid size-7 shrink-0 place-items-center rounded-sm [&_svg]:size-4"
          >
            {mark}
          </span>
        ) : null}
        <Heading level={3} size="heading-4">
          {title}
        </Heading>
        {state ? (
          <Text size="caption" tone="muted">
            {state}
          </Text>
        ) : null}
      </div>
      <Text as="p" className="text-pretty" size="label" tone="muted">
        {text}
      </Text>
      {command ? (
        <CommandRow
          className="mt-0.5"
          command={command}
          copyLabel={`Copy ${command}`}
        />
      ) : null}
      {link ? (
        <span className="-mt-1">
          <PageLink {...link} />
        </span>
      ) : null}
    </li>
  );
}

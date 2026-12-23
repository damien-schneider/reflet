"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLink } from "@/components/list/arrow-link";
import { useProjectContext } from "@/features/project/components/project-context";

interface ProNoteProps {
  /** What Pro adds here, in one sentence. */
  children: React.ReactNode;
  /** So the controls it is about can point at it. */
  id?: string;
}

/** Said once per page, next to what it unlocks. */
export function ProNote({ children, id }: ProNoteProps) {
  const { orgSlug } = useProjectContext();
  return (
    <div className="flex flex-col items-start">
      <Text as="p" className="text-pretty" id={id} size="label" tone="muted">
        {children}
      </Text>
      <ArrowLink href={`/dashboard/${orgSlug}/project/billing`}>
        See what Pro adds
      </ArrowLink>
    </div>
  );
}

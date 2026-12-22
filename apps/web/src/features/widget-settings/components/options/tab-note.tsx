"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLink } from "@/components/list/arrow-link";
import { useProjectContext } from "@/features/project/components/project-context";

const TABS = {
  notes: {
    link: "Write a release note",
    path: "/changelog",
    text: "Your published release notes, on a tab of the script tag widget.",
  },
  roadmap: {
    link: "Open the roadmap",
    path: "/roadmap",
    text: "What you plan and build, on a tab of the script tag widget.",
  },
} as const;

/** These two have nothing to set but on or off, so say what on means. */
export function TabNote({ tab }: { tab: keyof typeof TABS }) {
  const { orgSlug } = useProjectContext();
  const { link, path, text } = TABS[tab];
  return (
    <div className="flex flex-col items-start gap-1">
      <Text as="p" className="text-pretty" tone="muted">
        {text}
      </Text>
      <ArrowLink href={`/dashboard/${orgSlug}${path}`}>{link}</ArrowLink>
    </div>
  );
}

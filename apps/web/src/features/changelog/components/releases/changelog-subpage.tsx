"use client";

import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { pageLink } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";

interface ChangelogSubpageProps {
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** One sentence under the title. `null` while it loads. */
  summary?: React.ReactNode;
  title: string;
}

/** A page behind the releases, with the way back to them. */
export function ChangelogSubpage({
  actions,
  children,
  summary,
  title,
}: ChangelogSubpageProps) {
  const { orgSlug } = useProjectContext();
  const list = pageLink(orgSlug, "/changelog");
  return (
    <Page
      actions={actions}
      bar={<TopBar back={list} crumbs={[list, { label: title }]} />}
      summary={summary}
      title={title}
    >
      {children}
    </Page>
  );
}

"use client";

import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { useProjectContext } from "@/features/project/components/project-context";

interface ChangelogSubpageProps {
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Shorter than the title, where the section already says the rest. */
  crumb?: string;
  /** One sentence under the title. `null` while it loads. */
  summary?: React.ReactNode;
  title: string;
}

/** A page behind the releases, with the way back to them. */
export function ChangelogSubpage({
  actions,
  children,
  crumb,
  summary,
  title,
}: ChangelogSubpageProps) {
  const { orgSlug } = useProjectContext();
  const { list } = changelogLinks(orgSlug);
  return (
    <Page
      actions={actions}
      bar={
        <TopBar
          back={{ href: list, label: "Releases" }}
          crumbs={[
            { href: list, label: "Changelog" },
            { label: crumb ?? title },
          ]}
        />
      }
      summary={summary}
      title={title}
    >
      {children}
    </Page>
  );
}

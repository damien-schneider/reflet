"use client";

import { FileText } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { EmptyState } from "@/components/state/empty-state";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { AddSourceForm } from "@/features/ai-context/components/add-source-form";
import { SourceRow } from "@/features/ai-context/components/source-row";
import type { AiSource } from "@/features/ai-context/lib/source-facts";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";

const SUMMARY =
  "Pages about your product. The AI reads them before it clarifies a request, so it uses your words and not a guess.";

function Sources({ sources }: { sources: readonly AiSource[] | undefined }) {
  if (!sources) {
    return <ListSkeleton label="Loading the pages" shape="table" />;
  }
  if (sources.length === 0) {
    return (
      <EmptyState
        description="Start with the page that explains what your product does, then the docs people ask about most."
        icon={<FileText aria-hidden="true" />}
        title="No pages yet"
      />
    );
  }
  return (
    <RowCard label="Pages the AI reads">
      {sources.map((source) => (
        <SourceRow key={source._id} source={source} />
      ))}
    </RowCard>
  );
}

export function SourcesPage() {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const sources = useQuery(api.integrations.website_references.list, {
    organizationId,
  });

  return (
    <SettingsPage
      description={SUMMARY}
      title={PAGE_NAMES["/project/ai-sources"]}
    >
      <div className="flex flex-col gap-8">
        {isAdmin ? (
          <AddSourceForm />
        ) : (
          <ReadOnlyNotice
            membersHref={`/dashboard/${orgSlug}/project/members`}
            toDo="add or remove pages"
          />
        )}
        <Sources sources={sources} />
      </div>
    </SettingsPage>
  );
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { useId, useState } from "react";
import { ArrowLink } from "@/components/list/arrow-link";
import { GroupHead } from "@/components/list/group-head";
import { DraftSelectionBar } from "@/features/changelog/components/releases/draft-selection-bar";
import { ReleaseRow } from "@/features/changelog/components/releases/release-row";
import type { DraftSelection } from "@/features/changelog/hooks/releases/use-draft-selection";
import { useDraftSelection } from "@/features/changelog/hooks/releases/use-draft-selection";
import type { ReleaseActions } from "@/features/changelog/hooks/releases/use-release-actions";
import type {
  ReleaseGroups as Groups,
  ReleaseRow as Release,
  SubscriberCount,
} from "@/features/changelog/lib/releases/release-copy";

interface SharedProps {
  actions: ReleaseActions | null;
  orgSlug: string;
  subscribers: SubscriberCount | null;
}

interface RowsProps extends SharedProps {
  label: string;
  releases: readonly Release[];
  selection?: DraftSelection;
}

function Rows({ label, releases, selection, ...shared }: RowsProps) {
  return (
    <ul aria-label={label}>
      {releases.map((release) => (
        <ReleaseRow
          key={release.id}
          release={release}
          selection={
            selection?.isSelecting && selection.selectableIds.has(release.id)
              ? {
                  isSelected: selection.selectedIds.has(release.id),
                  onToggle: () => selection.toggle(release.id),
                }
              : undefined
          }
          {...shared}
        />
      ))}
    </ul>
  );
}

function Drafts({
  releases,
  ...shared
}: SharedProps & { releases: readonly Release[] }) {
  const contentId = useId();
  const [isOpen, setIsOpen] = useState(true);
  const selection = useDraftSelection(releases);
  const importedCount = selection.selectableIds.size;
  if (releases.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <GroupHead
          collapse={{
            contentId,
            isOpen,
            onToggle: () => setIsOpen(!isOpen),
          }}
          count={releases.length}
          label="Drafts"
        />
        {shared.actions && importedCount > 0 && !selection.isSelecting ? (
          <Button
            onClick={() => {
              setIsOpen(true);
              selection.selectAll();
            }}
            variant="quiet"
          >
            Review {importedCount} from your git history
          </Button>
        ) : null}
      </div>
      <div id={contentId}>
        {isOpen ? (
          <Rows
            label="Drafts"
            releases={releases}
            selection={selection}
            {...shared}
          />
        ) : null}
      </div>
      <DraftSelectionBar selection={selection} />
    </section>
  );
}

interface ReleaseGroupsProps extends SharedProps {
  groups: Groups;
  hasMore: boolean;
  isLoadingMore: boolean;
  isPublic: boolean;
  onShowMore: () => void;
}

/** Scheduled, then what is being written, then what went out. */
export function ReleaseGroups({
  groups,
  hasMore,
  isLoadingMore,
  isPublic,
  onShowMore,
  ...shared
}: ReleaseGroupsProps) {
  const { drafts, published, scheduled } = groups;
  return (
    <div className="flex flex-col gap-5">
      {scheduled.length > 0 ? (
        <section className="flex flex-col gap-2">
          <GroupHead count={scheduled.length} label="Scheduled" />
          <Rows label="Scheduled" releases={scheduled} {...shared} />
        </section>
      ) : null}
      <Drafts releases={drafts} {...shared} />
      {published.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <GroupHead label="Published" />
            <ArrowLink href={`/${shared.orgSlug}/changelog`}>
              {isPublic ? "See what your customers see" : "Open the changelog"}
            </ArrowLink>
          </div>
          <Rows label="Published" releases={published} {...shared} />
          {hasMore ? (
            <Button
              className="self-start"
              disabled={isLoadingMore}
              focusableWhenDisabled
              onClick={onShowMore}
              variant="surface"
            >
              {isLoadingMore ? "Loading…" : "Show more"}
            </Button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

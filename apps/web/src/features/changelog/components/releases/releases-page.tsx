"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { GearSix, Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Page } from "@/components/page/page-frame";
import { BackfillStatus } from "@/features/changelog/components/backfill/backfill-status";
import { NoReleases } from "@/features/changelog/components/releases/no-releases";
import { ReleaseGroups } from "@/features/changelog/components/releases/release-groups";
import { SubscribersSheet } from "@/features/changelog/components/subscribers/subscribers-sheet";
import { useReleaseActions } from "@/features/changelog/hooks/releases/use-release-actions";
import type { SubscriberCount } from "@/features/changelog/lib/releases/release-copy";
import {
  groupReleases,
  releasesSentence,
} from "@/features/changelog/lib/releases/release-copy";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";

/** How many published releases each "Show more" adds. */
const PAGE_SIZE = 30;

interface ReleasesPageProps {
  isAdmin: boolean;
  org: MemberOrganization;
}

function PageActions({
  org,
  subscribers,
}: {
  org: MemberOrganization;
  subscribers: SubscriberCount | null | undefined;
}) {
  const links = changelogLinks(org.slug);
  return (
    <>
      {subscribers ? (
        <SubscribersSheet
          isPublic={org.isPublic}
          organizationId={org._id}
          orgSlug={org.slug}
          subscribers={subscribers}
        />
      ) : null}
      <Tooltip>
        <TooltipTrigger
          render={
            <ButtonLink
              aria-label="Changelog settings"
              iconOnly
              render={<Link href={links.settings} />}
              variant="ghost"
            >
              <GearSix aria-hidden="true" />
            </ButtonLink>
          }
        />
        <TooltipContent>Changelog settings</TooltipContent>
      </Tooltip>
      <ButtonLink render={<Link href={links.new} />} variant="solid">
        <Plus aria-hidden="true" />
        New release
      </ButtonLink>
    </>
  );
}

function useReleasePages(organizationId: MemberOrganization["_id"]) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const current = useQuery(api.changelog.releases.list.forTeam, {
    organizationId,
    publishedLimit: limit,
  });
  // The page before stays on screen while a longer one loads.
  const previous = useQuery(api.changelog.releases.list.forTeam, {
    organizationId,
    publishedLimit: Math.max(PAGE_SIZE, limit - PAGE_SIZE),
  });
  return {
    isLoadingMore: current === undefined,
    list: current ?? previous,
    showMore: () => setLimit(limit + PAGE_SIZE),
  };
}

export function ReleasesPage({ isAdmin, org }: ReleasesPageProps) {
  const { isLoadingMore, list, showMore } = useReleasePages(org._id);
  const subscribers = useQuery(
    api.changelog.subscriptions.getAnnouncementAudience,
    { organizationId: org._id }
  );
  const actions = useReleaseActions();
  const groups = list ? groupReleases(list) : null;
  const isEmpty = list?.published.length === 0 && list.unpublished.length === 0;

  return (
    <Page
      actions={
        isAdmin ? <PageActions org={org} subscribers={subscribers} /> : null
      }
      summary={
        groups && subscribers
          ? releasesSentence({ isPublic: org.isPublic, subscribers }, groups)
          : null
      }
      title={PAGE_NAMES["/changelog"]}
    >
      <div className="flex flex-1 flex-col gap-5">
        {isAdmin ? <BackfillStatus organizationId={org._id} /> : null}
        {groups ? null : (
          <ListSkeleton label="Loading releases" shape="table" />
        )}
        {isEmpty ? (
          <NoReleases
            isAdmin={isAdmin}
            isPublic={org.isPublic}
            organizationId={org._id}
            orgSlug={org.slug}
          />
        ) : null}
        {groups && !isEmpty ? (
          <ReleaseGroups
            actions={isAdmin ? actions : null}
            groups={groups}
            hasMore={list?.hasMorePublished ?? false}
            isLoadingMore={isLoadingMore}
            isPublic={org.isPublic}
            onShowMore={showMore}
            orgSlug={org.slug}
            subscribers={subscribers ?? null}
          />
        ) : null}
      </div>
    </Page>
  );
}

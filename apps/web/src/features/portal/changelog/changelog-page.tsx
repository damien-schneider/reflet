"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { CaretDownIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { EmptyState } from "@/components/state/empty-state";
import { WrittenText } from "@/components/written/written-text";
import { ReleaseIdeas } from "@/features/portal/changelog/release-ideas";
import { ReleaseStamp } from "@/features/portal/changelog/release-stamp";
import { useShownReleases } from "@/features/portal/changelog/use-shown-releases";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { PortalPageHead } from "@/features/portal/shell/frame/page-head";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import { ReleaseUpdates } from "@/features/portal/updates/release-updates";

export type PublishedReleases = FunctionReturnType<
  typeof api.changelog.queries.listPublished
>;

type PublishedRelease = PublishedReleases[number];

const GRID = "gap-x-8 gap-y-4 md:grid md:grid-cols-[11rem_minmax(0,1fr)]";

function ReleaseEntry({
  links,
  release,
}: {
  links: PortalLinks;
  release: PublishedRelease;
}) {
  const { _id, description, feedback, publishedAt, title, version } = release;
  return (
    <article
      className={`border-line flex scroll-mt-6 flex-col border-t pt-8 pb-12 first:border-t-0 first:pt-0 ${GRID}`}
      id={`release-${_id}`}
    >
      <ReleaseStamp
        className="md:sticky md:top-8 md:flex-col-reverse md:gap-1 md:self-start md:pt-1.5"
        publishedAt={publishedAt ?? release._creationTime}
        version={version}
      />
      <div className="flex min-w-0 flex-col gap-4">
        <Heading level={2} size="heading-1">
          <Link
            className="text-balance break-words underline-offset-4 hover:underline"
            href={links.release(_id)}
          >
            {title}
          </Link>
        </Heading>
        {description ? (
          <WrittenText headingLevel={3} text={description} />
        ) : null}
        <ReleaseIdeas
          hrefOf={links.idea}
          ideas={feedback.map(({ _id: id, ...idea }) => ({ id, ...idea }))}
          release={title}
        />
      </div>
    </article>
  );
}

function ChangelogSkeleton() {
  return (
    <div className="flex flex-col gap-14" role="status">
      <span className="sr-only">Loading releases</span>
      {["first", "second"].map((release) => (
        <div className={`flex flex-col ${GRID}`} key={release}>
          <Skeleton className="h-4 w-28" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-7 w-72 max-w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Releases({
  links,
  releases,
}: {
  links: PortalLinks;
  releases: PublishedReleases;
}) {
  const { left, shown, showMore } = useShownReleases(
    releases.map(({ _id }) => _id)
  );
  return (
    <div className="flex flex-col">
      {releases.slice(0, shown).map((release) => (
        <ReleaseEntry key={release._id} links={links} release={release} />
      ))}
      {left > 0 ? (
        <Button
          className="self-center"
          onClick={showMore}
          size="lg"
          variant="quiet"
        >
          Show older releases
          <CaretDownIcon aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

function ReadyChangelog({
  portal,
  seed,
}: {
  portal: Portal;
  seed: PublishedReleases | null;
}) {
  const { links, org } = portal;
  const releases =
    useQuery(api.changelog.queries.listPublished, {
      organizationId: org._id,
      publicOnly: true,
    }) ??
    seed ??
    undefined;
  return (
    <PortalPage className="gap-10">
      <PortalPageHead
        actions={<ReleaseUpdates label="Subscribe" portal={portal} />}
        title="Changelog"
      >
        What’s new in {org.name}.
      </PortalPageHead>
      {releases === undefined ? <ChangelogSkeleton /> : null}
      {releases?.length === 0 ? (
        <EmptyState
          description={`When ${org.name} ships something, you read about it here.`}
          icon={<ProductIcon name="changelog" />}
          title="No releases yet"
        />
      ) : null}
      {releases && releases.length > 0 ? (
        <Releases links={links} releases={releases} />
      ) : null}
    </PortalPage>
  );
}

/** Everything that shipped, newest first. */
export function ChangelogPage({
  request,
  seed,
}: {
  request: PortalRequest;
  seed: PublishedReleases | null;
}) {
  const portal = usePortal(request);
  return portal ? <ReadyChangelog portal={portal} seed={seed} /> : null;
}

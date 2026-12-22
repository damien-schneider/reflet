"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CaretRightIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";
import { WrittenText } from "@/components/written/written-text";
import { releaseDay } from "@/features/portal/changelog/release-day";
import { ReleaseIdeas } from "@/features/portal/changelog/release-ideas";
import { ReleaseStamp } from "@/features/portal/changelog/release-stamp";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { BackLink } from "@/features/portal/shell/frame/back-bar";
import { PortalColumn } from "@/features/portal/shell/frame/portal-column";
import { ReleaseUpdates } from "@/features/portal/updates/release-updates";

export type ReleaseDetail = NonNullable<
  FunctionReturnType<typeof api.changelog.releases.permalink.getPublished>
>;

type Neighbour = NonNullable<ReleaseDetail["next"]>;

function NeighbourRow({
  href,
  name,
  release: { publishedAt, title, version },
}: {
  href: string;
  /** "Newer release". */
  name: string;
  release: Neighbour;
}) {
  return (
    <li className="group/release has-[a:focus-visible]:outline-ring relative flex min-h-11 items-center gap-2.5 rounded-md has-[a:focus-visible]:outline-2">
      {version ? (
        <Text as="span" numeric size="label" tone="muted">
          {version}
        </Text>
      ) : null}
      <Link
        className="min-w-0 flex-1 outline-none after:absolute after:inset-0"
        href={href}
      >
        <span className="sr-only">{name}: </span>
        <Text
          as="span"
          className="line-clamp-2 break-words"
          size="body-lg"
          weight="medium"
        >
          {title}
        </Text>
      </Link>
      {publishedAt ? (
        <Text
          as="span"
          className="shrink-0 max-sm:hidden"
          size="label"
          tone="muted"
        >
          {releaseDay(publishedAt)}
        </Text>
      ) : null}
      <CaretRightIcon
        aria-hidden="true"
        className="text-muted-foreground ease-standard size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover/release:translate-x-0.5 motion-reduce:transition-none"
      />
    </li>
  );
}

function ReleaseArticle({
  portal,
  release,
}: {
  portal: Portal;
  release: ReleaseDetail;
}) {
  const { links } = portal;
  const { next, previous, publishedAt, title, version } = release;
  const stamp = { publishedAt, version };
  return (
    <>
      <div className="mt-2 flex min-h-11 items-center justify-between gap-4 sm:mt-5">
        <div className="sm:hidden">
          <BackLink href={links.changelog} label="Changelog" />
        </div>
        <ReleaseStamp className="max-sm:hidden" {...stamp} />
        <ReleaseUpdates label="Subscribe" portal={portal} />
      </div>
      <article className="mt-3 flex flex-col gap-6 sm:mt-4">
        <div className="flex flex-col gap-2">
          <ReleaseStamp className="sm:hidden" {...stamp} />
          <Heading
            className="text-balance break-words"
            level={1}
            size="display"
          >
            {title}
          </Heading>
        </div>
        {release.description ? (
          <WrittenText text={release.description} />
        ) : null}
        <ReleaseIdeas
          hrefOf={links.idea}
          ideas={release.requests}
          release={title}
        />
      </article>
      {next || previous ? (
        <nav aria-label="Other releases" className="mt-10">
          <ul className="border-line flex flex-col border-t pt-3">
            {next ? (
              <NeighbourRow
                href={links.release(next.id)}
                name="Newer release"
                release={next}
              />
            ) : null}
            {previous ? (
              <NeighbourRow
                href={links.release(previous.id)}
                name="Older release"
                release={previous}
              />
            ) : null}
          </ul>
        </nav>
      ) : null}
    </>
  );
}

function ReleaseSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-4" role="status">
      <span className="sr-only">Loading the release</span>
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
}

interface ReleasePageProps {
  /** An id, or a version such as "4.2". */
  name: string;
  request: PortalRequest;
  seed: ReleaseDetail | null;
}

function ReleaseOf({
  name,
  portal,
  seed,
}: Omit<ReleasePageProps, "request"> & { portal: Portal }) {
  const live = useQuery(api.changelog.releases.permalink.getPublished, {
    organizationId: portal.org._id,
    release: name,
  });
  const release = live === undefined ? seed : live;
  if (release) {
    return <ReleaseArticle portal={portal} release={release} />;
  }
  return live === undefined ? (
    <ReleaseSkeleton />
  ) : (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={portal.links.changelog} />}
          size="lg"
          variant="surface"
        >
          See the changelog
        </ButtonLink>
      }
      className="flex-1"
      description="It may be gone, or not published yet."
      headingLevel={1}
      title="Release not found"
    />
  );
}

/** One release, at an address that can be shared. */
export function ReleasePage({ name, request, seed }: ReleasePageProps) {
  const portal = usePortal(request);
  return portal ? (
    <PortalColumn>
      <ReleaseOf name={name} portal={portal} seed={seed} />
    </PortalColumn>
  ) : null;
}

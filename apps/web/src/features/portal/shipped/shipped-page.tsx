"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading, Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { LinkedinLogoIcon, XLogoIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { votesText } from "@/components/request/vote/format-count";
import { EmptyState } from "@/components/state/empty-state";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { BackBar } from "@/features/portal/shell/frame/back-bar";
import { PortalColumn } from "@/features/portal/shell/frame/portal-column";

export type ShippedIdea = NonNullable<
  FunctionReturnType<typeof api.feedback.queries.getShippedMeta>
>;

const xUrl = (title: string, team: string, url: string): string =>
  `https://x.com/intent/post?${new URLSearchParams({ text: `${team} shipped "${title}"`, url })}`;

const linkedInUrl = (url: string): string =>
  `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`;

function Share({
  address,
  shipped,
}: {
  address: string;
  shipped: ShippedIdea;
}) {
  const { orgName, title } = shipped;
  return (
    <section
      aria-label="Tell others"
      className="flex flex-wrap justify-center gap-2"
    >
      <CopyButton
        label="Copy link"
        size="lg"
        text="Copy link"
        value={address}
        variant="solid"
      />
      <ButtonLink
        href={xUrl(title, orgName, address)}
        rel="noopener noreferrer"
        size="lg"
        target="_blank"
        variant="surface"
      >
        <XLogoIcon aria-hidden="true" />
        Share on X
      </ButtonLink>
      <ButtonLink
        href={linkedInUrl(address)}
        rel="noopener noreferrer"
        size="lg"
        target="_blank"
        variant="surface"
      >
        <LinkedinLogoIcon aria-hidden="true" />
        Share on LinkedIn
      </ButtonLink>
    </section>
  );
}

function ShippedStory({
  address,
  id,
  portal: { links },
  shipped,
}: {
  address: string;
  id: string;
  portal: Portal;
  shipped: ShippedIdea;
}) {
  const { orgName, releaseId, releaseTitle, title, voteCount } = shipped;
  return (
    <>
      <BackBar href={links.idea(id)} label="The idea" />
      <article className="flex flex-1 flex-col items-center justify-center gap-10 py-10 text-center">
        <div className="flex flex-col items-center gap-4">
          <StageIcon label="You asked, it shipped" status="completed" />
          <Heading
            className="max-w-150 text-balance break-words"
            level={1}
            size="display"
          >
            {title}
          </Heading>
          <Text as="p" className="text-pretty" size="body-lg" tone="muted">
            {voteCount > 0 ? `${votesText(voteCount)}, then ` : "Shipped by "}
            {voteCount > 0 ? `${orgName} shipped it` : orgName}
            {releaseId && releaseTitle ? (
              <>
                {" in "}
                <TextLink render={<Link href={links.release(releaseId)} />}>
                  {releaseTitle}
                </TextLink>
              </>
            ) : null}
            .
          </Text>
        </div>
        <Share address={address} shipped={shipped} />
      </article>
    </>
  );
}

function NotShipped({ home }: { home: string }) {
  return (
    <EmptyState
      action={
        <ButtonLink render={<Link href={home} />} size="lg" variant="surface">
          See all ideas
        </ButtonLink>
      }
      className="flex-1"
      description="This idea doesn’t exist, isn’t public, or hasn’t shipped yet."
      headingLevel={1}
      title="Update not found"
    />
  );
}

interface ShippedPageProps {
  /** The full address, as it is shared. */
  address: string;
  id: string;
  request: PortalRequest;
  seed: ShippedIdea | null;
}

function ShippedOf({
  portal,
  seed,
  ...page
}: Omit<ShippedPageProps, "request"> & { portal: Portal }) {
  const live = useQuery(api.feedback.queries.getShippedMeta, { id: page.id });
  const shipped = live === undefined ? seed : live;
  // Only what this workspace shipped appears under its name.
  if (shipped?.orgSlug === portal.org.slug) {
    return <ShippedStory portal={portal} shipped={shipped} {...page} />;
  }
  return live === undefined ? (
    <Skeleton
      aria-label="Loading the update"
      className="mt-20 h-40 w-full"
      shape="panel"
    />
  ) : (
    <NotShipped home={portal.links.home} />
  );
}

/** Good news, made to be passed on. */
export function ShippedPage({ request, ...page }: ShippedPageProps) {
  const portal = usePortal(request);
  return portal ? (
    <PortalColumn>
      <ShippedOf portal={portal} {...page} />
    </PortalColumn>
  ) : null;
}

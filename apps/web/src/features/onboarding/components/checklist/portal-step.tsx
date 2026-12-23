"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, Globe } from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { CopyButton } from "@/components/copy-button";
import { usePublishPortal } from "@/features/dashboard/hooks/use-public-page";
import { portalAddress } from "@/features/project/lib/root-domain";

/** The address of the portal, and the switch when nobody can open it yet. */
export function PortalStep({ org }: { org: MemberOrganization }) {
  const { isPending, publish } = usePublishPortal();
  const address = portalAddress(org.slug);

  if (!org.isPublic) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Text as="p" className="text-pretty" tone="muted">
          Only your team sees the portal now. Open it, and customers post ideas
          and vote at {address}.
        </Text>
        <Button
          disabled={isPending}
          focusableWhenDisabled
          onClick={() => publish(org)}
          variant="solid"
        >
          {isPending ? <Spinner data-icon="inline-start" size="xs" /> : null}
          Make it public
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Text as="p" className="text-pretty" tone="muted">
        Your portal is public. Share the link so customers can post ideas and
        vote.
      </Text>
      <div className="bg-well flex min-h-11 items-center gap-2.5 rounded-lg ps-3.5 pe-1">
        <Globe
          aria-hidden="true"
          className="text-muted-foreground size-4.25 shrink-0"
        />
        <Text as="span" className="min-w-0 flex-1 truncate" title={address}>
          {address}
        </Text>
        <CopyButton
          label="Copy the address of your portal"
          text="Copy link"
          value={`https://${address}`}
          variant="solid"
        />
      </div>
      <ButtonLink
        className="self-start"
        href={`/${org.slug}`}
        rel="noopener"
        target="_blank"
        variant="ghost"
      >
        Open it
        <span className="sr-only"> (opens in a new tab)</span>
        <ArrowUpRight aria-hidden="true" />
      </ButtonLink>
    </div>
  );
}

"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import { AvatarStack } from "@/components/person/avatar-stack";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { PortalMark } from "@/features/portal/shell/portal-mark";
import type { SupportProfile } from "@/features/portal/support/support-words";
import {
  replyFacts,
  troubleWords,
} from "@/features/portal/support/support-words";
import { useSideQuery } from "@/hooks/use-side-query";

interface AsideLinkProps {
  href: string;
  icon: ProductIconName;
  label: string;
  /** What is wrong right now, so nobody has to go and look. */
  trouble?: string;
}

function AsideLink({ href, icon, label, trouble }: AsideLinkProps) {
  return (
    <li>
      <Link
        className="group/link flex min-h-9.5 items-center gap-3 rounded-md pointer-coarse:min-h-11"
        href={href}
      >
        <ProductIcon
          className="text-muted-foreground size-5 shrink-0"
          name={icon}
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <Text as="span" weight="medium">
            {label}
          </Text>
          {trouble ? (
            <Text as="span" size="label" tone="danger">
              {trouble}
            </Text>
          ) : null}
        </span>
        <ArrowUpRightIcon
          aria-hidden="true"
          className="text-muted-foreground group-hover/link:text-foreground size-4 shrink-0 transition-colors duration-(--duration-fast)"
        />
      </Link>
    </li>
  );
}

const whereRepliesGo = (viewer: PortalViewer): string => {
  if (viewer.kind !== "person") {
    return "You can follow the conversation on this page, without an account.";
  }
  return viewer.isEmailVerified
    ? "We email you when there is a reply. You can also follow the conversation here."
    : "You can follow the conversation on this page.";
};

interface SupportAsideProps {
  portal: Portal;
  profile: SupportProfile | null | undefined;
  viewer: PortalViewer;
}

/** Who reads the message, when they answer, and what may answer it already. */
export function SupportAside({ portal, profile, viewer }: SupportAsideProps) {
  const { links, org } = portal;
  const { data: health } = useSideQuery(
    api.status.monitors.getAggregateStatus,
    {
      organizationId: org._id,
    }
  );
  const people = (profile?.members ?? []).map(({ image, name }) => ({
    avatarUrl: image,
    id: name,
    name,
  }));
  return (
    <aside
      aria-label={`${org.name} support`}
      className="flex flex-col gap-4 md:pt-1"
    >
      {people.length > 0 ? (
        <AvatarStack people={people} size={52} />
      ) : (
        <PortalMark org={org} size="profile" />
      )}
      <Heading level={2} size="heading-3">
        {org.name} support
      </Heading>
      <Text as="p" className="text-pretty" tone="muted">
        {whereRepliesGo(viewer)}
      </Text>
      {replyFacts(profile).map((fact) => (
        <Text as="p" className="text-pretty" key={fact} tone="muted">
          {fact}
        </Text>
      ))}
      <ul className="flex flex-col">
        {health && health.status !== "no_monitors" ? (
          <AsideLink
            href={links.status}
            icon="status"
            label="Check system status"
            trouble={troubleWords(health.status)}
          />
        ) : null}
        <AsideLink
          href={links.roadmap}
          icon="roadmap"
          label="View the roadmap"
        />
        <AsideLink href={links.home} icon="feedback" label="Suggest an idea" />
      </ul>
    </aside>
  );
}

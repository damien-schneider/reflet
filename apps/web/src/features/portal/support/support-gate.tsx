"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/state/empty-state";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";

/** A page of support, or an honest word when the team doesn't offer it. */
export function SupportGate({
  children,
  request,
}: {
  children: (portal: Portal) => ReactNode;
  request: PortalRequest;
}) {
  const portal = usePortal(request);
  if (!portal) {
    return null;
  }
  if (portal.org.supportEnabled) {
    return children(portal);
  }
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={portal.links.home} />}
          size="lg"
          variant="surface"
        >
          See all ideas
        </ButtonLink>
      }
      className="flex-1"
      description={`${portal.org.name} doesn’t answer messages here. You can still share an idea.`}
      headingLevel={1}
      title="Support unavailable"
    />
  );
}

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { LockSimpleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";

/** Private and missing workspaces say the same, so nobody can guess names. */
export function OrgNotFound() {
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href="/dashboard/workspaces" />}
          variant="surface"
        >
          Your workspaces
        </ButtonLink>
      }
      className="min-h-[70dvh] flex-1"
      description="It doesn’t exist, or nobody invited you yet. Check the address, or ask an admin of the workspace for an invite."
      headingLevel={1}
      icon={<LockSimpleIcon aria-hidden="true" />}
      title="You can’t open this workspace"
    />
  );
}

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { CompassIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";

export default function WorkspacePageNotFound() {
  return (
    <EmptyState
      action={
        <ButtonLink render={<Link href="/dashboard" />} variant="surface">
          Back to the dashboard
        </ButtonLink>
      }
      className="flex-1"
      description="The address may be mistyped, or the page moved. Everything else is in the menu."
      headingLevel={1}
      icon={<CompassIcon aria-hidden="true" />}
      title="This page isn’t here"
    />
  );
}

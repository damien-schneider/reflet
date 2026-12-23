import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import { MissingItem } from "@/components/state/missing-item";

export default function WorkspacePageNotFound() {
  return (
    <MissingItem
      action={
        <ButtonLink render={<Link href="/dashboard" />} variant="surface">
          Back to the dashboard
        </ButtonLink>
      }
      description="The address may be mistyped, or the page moved. Everything else is in the menu."
      headingLevel={1}
      thing="page"
    />
  );
}

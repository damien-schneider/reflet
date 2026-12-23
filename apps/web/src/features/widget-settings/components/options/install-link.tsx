"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Code } from "@phosphor-icons/react";
import Link from "next/link";
import { useProjectContext } from "@/features/project/components/project-context";

export function InstallLink() {
  const { orgSlug } = useProjectContext();
  return (
    <div className="flex pt-2">
      <ButtonLink
        className="[--cui-button-padding-inline:0px]"
        render={<Link href={`/dashboard/${orgSlug}/in-app`} />}
        variant="quiet"
      >
        <Code aria-hidden="true" />
        Installation instructions
      </ButtonLink>
    </div>
  );
}

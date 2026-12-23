"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePreviewDraft } from "@/components/preview/preview-bridge";
import type { Portal } from "@/features/portal/lib/portal-request";

/** For the team only: they came to look at what their customers see. */
export function TeamReturn({ org }: Pick<Portal, "org">) {
  const isPreview = usePreviewDraft("portal") !== null;
  if (isPreview) {
    return null;
  }
  return (
    <div className="bg-card shadow-floating fixed bottom-4 left-4 z-(--z-sticky) rounded-lg max-lg:hidden print:hidden">
      <ButtonLink
        render={<Link href={`/dashboard/${org.slug}`} />}
        size="sm"
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden="true" />
        Dashboard
      </ButtonLink>
    </div>
  );
}

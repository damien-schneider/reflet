"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, CaretRight } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RoadmapSummary } from "@/features/roadmap/lib/board-copy";
import { addressOf, publicShare } from "@/features/roadmap/lib/board-copy";

const Dot = ({ isPublic }: { isPublic: boolean }) => (
  <span
    aria-hidden="true"
    className={`size-1.75 shrink-0 rounded-full ${isPublic ? "bg-olive" : "bg-faint"}`}
  />
);

function PrivateLine({
  isAdmin,
  organizationId,
}: Pick<PublicLineProps, "isAdmin" | "organizationId">) {
  const update = useMutation(api.organizations.mutations.update);
  const setPublic = (isPublic: boolean) =>
    update({ id: organizationId, isPublic });

  const handleMakePublic = async () => {
    try {
      await setPublic(true);
      showUndoToast({
        message: "Anyone with the link can now see this workspace",
        onUndo: () => setPublic(false),
      });
    } catch {
      toast.error("Couldn’t make this workspace public. Try again.");
    }
  };

  return (
    <Text
      as="p"
      className="flex flex-wrap items-center gap-x-1.5"
      size="label"
      tone="muted"
    >
      <Dot isPublic={false} />
      Private. Only your team can open this roadmap.
      {isAdmin ? (
        <Button
          className="[--cui-button-gap:0.125rem] [--cui-button-padding-inline:0px]"
          onClick={handleMakePublic}
          size="xs"
          variant="quiet"
        >
          Make the workspace public
          <CaretRight aria-hidden="true" />
        </Button>
      ) : null}
    </Text>
  );
}

interface PublicLineProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
  summary: RoadmapSummary;
}

/** Keeps the line open. It wraps once on a phone. */
export function PublicLineSkeleton() {
  return (
    <Text
      as="div"
      className="flex h-lh items-center max-sm:h-[2lh]"
      size="label"
    >
      <Skeleton className="h-2.5 w-80 max-w-full" />
    </Text>
  );
}

/** Where customers see this board, and how much of it. */
export function PublicLine({ summary, ...rest }: PublicLineProps) {
  if (!summary.publicUrl) {
    return <PrivateLine {...rest} />;
  }
  return (
    <Text
      as="p"
      className="flex min-w-0 flex-wrap items-center gap-x-1.5"
      size="label"
      tone="muted"
    >
      <Dot isPublic />
      Public at
      <TextLink
        className="inline-flex min-w-0 items-center gap-1"
        href={summary.publicUrl}
        rel="noreferrer"
        target="_blank"
      >
        <Text
          as="span"
          className="truncate"
          size="label"
          tone="foreground"
          weight="medium"
        >
          {addressOf(summary.publicUrl)}
        </Text>
        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="sr-only">(opens in a new tab)</span>
      </TextLink>
      <span className="whitespace-nowrap">
        <span aria-hidden="true" className="me-1.5 max-sm:hidden">
          ·
        </span>
        {publicShare(summary)}
      </span>
    </Text>
  );
}

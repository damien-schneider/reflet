"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { CheckIcon, GitMergeIcon, LinkSimpleIcon } from "@phosphor-icons/react";
import { TopBar } from "@/components/page/top-bar";
import type { RequestMenuProps } from "@/features/feedback/request/bar/request-menu";
import { RequestMenu } from "@/features/feedback/request/bar/request-menu";
import { useCopyLink } from "@/features/feedback/request/bar/use-copy-link";
import type { Neighbours } from "@/features/feedback/request/use-neighbours";
import {
  useNeighbourKeys,
  useNeighbours,
} from "@/features/feedback/request/use-neighbours";
import { Pager } from "@/features/feedback/workspace/pager";

function RequestPager({ goNext, goPrevious, position }: Neighbours) {
  return position ? (
    <span className="max-md:hidden">
      <Pager
        goNext={goNext}
        goPrevious={goPrevious}
        kind="list"
        noun="request"
        text={`${position.index} of ${position.total}`}
      />
    </span>
  ) : null;
}

function CopyLinkButton() {
  const { copyLink, state } = useCopyLink();
  const label = state === "copied" ? "Link copied" : "Copy link";
  return (
    <span className="max-sm:hidden">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              aria-label={label}
              iconOnly
              onClick={copyLink}
              variant="quiet"
            />
          }
        >
          {state === "copied" ? (
            <CheckIcon aria-hidden="true" />
          ) : (
            <LinkSimpleIcon aria-hidden="true" />
          )}
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <span className="sr-only" role="status">
        {state === "copied" ? label : null}
      </span>
    </span>
  );
}

/** Where you are, the requests around it, and what can be done with it. */
export function RequestBar(props: Omit<RequestMenuProps, "backHref">) {
  const { onMerge, request, workspace } = props;
  const neighbours = useNeighbours(workspace.slug, request._id);
  useNeighbourKeys(neighbours);
  const { backHref } = neighbours;
  return (
    <TopBar
      actions={
        <>
          <RequestPager {...neighbours} />
          <CopyLinkButton />
          {onMerge ? (
            <Button
              className="max-sm:hidden"
              onClick={onMerge}
              variant="surface"
            >
              <GitMergeIcon aria-hidden="true" />
              Merge a duplicate
            </Button>
          ) : null}
          <RequestMenu {...props} backHref={backHref} />
        </>
      }
      back={{ href: backHref, label: "all requests" }}
      crumbs={[{ href: backHref, label: "Feedback" }, { label: request.title }]}
    />
  );
}

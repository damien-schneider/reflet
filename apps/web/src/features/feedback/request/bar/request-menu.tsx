"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import {
  BellIcon,
  BellSlashIcon,
  ClockCounterClockwiseIcon,
  DotsThreeIcon,
  GitMergeIcon,
  ImageIcon,
  LinkSimpleIcon,
  PencilSimpleIcon,
  PushPinIcon,
  PushPinSlashIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { GithubMark } from "@/components/brand/github-mark";
import { usePinRequest } from "@/features/feedback/actions/use-pin-request";
import { useTrashRequests } from "@/features/feedback/actions/use-trash-request";
import { AudienceSubMenu } from "@/features/feedback/request/bar/audience-items";
import { useCopyLink } from "@/features/feedback/request/bar/use-copy-link";
import { useFollow } from "@/features/feedback/request/bar/use-follow";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useCreateGithubIssue } from "@/features/github/hooks/use-create-github-issue";
import { useLeaveSignal } from "@/hooks/use-leave-signal";

export interface RequestMenuProps {
  backHref: string;
  onAddScreenshot: () => void;
  /** Left out for people who may not change the words. */
  onEdit?: () => void;
  /** Left out once it is merged itself. */
  onMerge?: () => void;
  onOpenHistory: () => void;
  request: RequestDetail;
  workspace: RequestWorkspace;
}

function AdminItems({
  request,
  workspace,
}: Pick<RequestMenuProps, "request" | "workspace">) {
  const pin = usePinRequest();
  const { isCreatingGithubIssue, onCreateGithubIssue } = useCreateGithubIssue({
    feedbackId: request._id,
    organizationId: request.organizationId,
  });
  const PinItemIcon = request.isPinned ? PushPinSlashIcon : PushPinIcon;
  const hasIssue = request.githubIssueNumber !== undefined;
  return (
    <>
      <DropdownMenuItem onClick={() => pin(request)}>
        <PinItemIcon aria-hidden="true" />
        {request.isPinned ? "Unpin" : "Pin to the top"}
      </DropdownMenuItem>
      <AudienceSubMenu request={request} workspace={workspace} />
      {onCreateGithubIssue && !hasIssue ? (
        <DropdownMenuItem
          disabled={isCreatingGithubIssue}
          onClick={onCreateGithubIssue}
        >
          <GithubMark />
          Send to GitHub
        </DropdownMenuItem>
      ) : null}
    </>
  );
}

/** What the bar has no room for on a phone. */
function PhoneItems({ onMerge }: Pick<RequestMenuProps, "onMerge">) {
  const { copyLink } = useCopyLink();
  return (
    <>
      {onMerge ? (
        <DropdownMenuItem className="sm:hidden" onClick={onMerge}>
          <GitMergeIcon aria-hidden="true" />
          Merge a duplicate
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem className="sm:hidden" onClick={copyLink}>
        <LinkSimpleIcon aria-hidden="true" />
        Copy link
      </DropdownMenuItem>
    </>
  );
}

/** Back to the list, unless they went on to another request meanwhile. */
function useTrash({
  backHref,
  request,
}: Pick<RequestMenuProps, "backHref" | "request">) {
  const router = useRouter();
  const trash = useTrashRequests();
  const leaveSignal = useLeaveSignal();
  return async () => {
    const signal = leaveSignal();
    if ((await trash([request._id])) && !signal.aborted) {
      router.push(backHref);
    }
  };
}

export function RequestMenu(props: RequestMenuProps) {
  const { onAddScreenshot, onEdit, onMerge, onOpenHistory } = props;
  const { request, workspace } = props;
  const { isFollowing, toggleFollow } = useFollow(request._id);
  const moveToTrash = useTrash(props);
  const FollowIcon = isFollowing ? BellSlashIcon : BellIcon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button aria-label="More for this request" iconOnly variant="quiet">
            <DotsThreeIcon aria-hidden="true" weight="bold" />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <PhoneItems onMerge={onMerge} />
        {onEdit ? (
          <DropdownMenuItem onClick={onEdit}>
            <PencilSimpleIcon aria-hidden="true" />
            Edit
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={toggleFollow}>
          <FollowIcon aria-hidden="true" />
          {isFollowing ? "Stop following" : "Follow"}
        </DropdownMenuItem>
        {workspace.isAdmin ? (
          <AdminItems request={request} workspace={workspace} />
        ) : null}
        <DropdownMenuItem onClick={onAddScreenshot}>
          <ImageIcon aria-hidden="true" />
          Add a screenshot
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onOpenHistory}>
          <ClockCounterClockwiseIcon aria-hidden="true" />
          History
        </DropdownMenuItem>
        {request.canChange ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={moveToTrash} tone="danger">
              <TrashIcon aria-hidden="true" />
              Move to the trash
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

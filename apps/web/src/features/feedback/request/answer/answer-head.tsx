"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { PersonAvatar } from "@/components/person/person-avatar";
import { useAssignOwner } from "@/features/feedback/actions/use-assign-owner";
import { OwnerMenu } from "@/features/feedback/properties/owner-menu";
import { PAGE_KEYS } from "@/features/feedback/workspace/page-keys";
import { toPerson } from "@/features/feedback/workspace/request-person";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { personName } from "@/lib/person";

interface AnswerHeadProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

function OwnerText({ assignee }: Pick<RequestDetail, "assignee">) {
  if (!assignee) {
    return (
      <Text as="span" size="label" tone="muted">
        No owner yet
      </Text>
    );
  }
  const owner = toPerson(assignee);
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Text as="span" className="truncate" size="label" tone="muted">
        {personName(owner)} owns it
      </Text>
      <PersonAvatar person={owner} size={22} />
    </span>
  );
}

function OwnerButton({ request, workspace }: AnswerHeadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const assign = useAssignOwner();
  useHotkeys("a", () => setIsOpen(true), PAGE_KEYS);
  const { assignee } = request;
  const owner = assignee ? personName(toPerson(assignee)) : null;
  return (
    <OwnerMenu
      align="end"
      currentId={request.assigneeId ?? null}
      onOpenChange={setIsOpen}
      onSelect={(next) => assign([request], next)}
      open={isOpen}
      workspaceId={workspace.id}
    >
      <Button
        aria-keyshortcuts="a"
        aria-label={owner ? `Owner: ${owner}` : "Choose an owner"}
        className="min-w-0 shrink [--cui-button-padding-inline:0.5rem] max-lg:-ms-2 lg:-me-2"
        variant="ghost"
      >
        <OwnerText assignee={assignee} />
      </Button>
    </OwnerMenu>
  );
}

/** "Our answer", and whose it is. On a phone the sheet has the title. */
export function AnswerHead(props: AnswerHeadProps) {
  return (
    <div className="flex min-h-7.5 items-center justify-between gap-4">
      <Heading
        className="shrink-0 max-lg:sr-only"
        level={2}
        size="label"
        weight="semibold"
      >
        Our answer
      </Heading>
      {props.workspace.isAdmin ? (
        <OwnerButton {...props} />
      ) : (
        <OwnerText assignee={props.request.assignee} />
      )}
    </div>
  );
}

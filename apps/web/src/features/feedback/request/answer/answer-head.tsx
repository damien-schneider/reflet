"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { PaneHead, PanePerson } from "@/components/page/pane/pane-head";
import { useAssignOwner } from "@/features/feedback/actions/use-assign-owner";
import { OwnerMenu } from "@/features/feedback/properties/owner-menu";
import { toPerson } from "@/features/feedback/workspace/request-person";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useSingleKey } from "@/hooks/use-single-key";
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
  return <PanePerson person={owner}>{personName(owner)} owns it</PanePerson>;
}

function OwnerButton({ request, workspace }: AnswerHeadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const assign = useAssignOwner();
  useKeyboardShortcuts({ a: () => setIsOpen(true) });
  const shortcut = useSingleKey("a");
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
        aria-keyshortcuts={shortcut}
        aria-label={owner ? `Owner: ${owner}` : "Choose an owner"}
        className="min-w-0 shrink [--cui-button-padding-inline:0.5rem] max-lg:-ms-2 lg:-me-2"
        variant="ghost"
      >
        <OwnerText assignee={assignee} />
      </Button>
    </OwnerMenu>
  );
}

/** "Our answer", and whose it is. */
export function AnswerHead(props: AnswerHeadProps) {
  return (
    <PaneHead title="Our answer">
      {props.workspace.isAdmin ? (
        <OwnerButton {...props} />
      ) : (
        <OwnerText assignee={props.request.assignee} />
      )}
    </PaneHead>
  );
}

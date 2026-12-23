"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import {
  ArrowBendUpLeftIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ReactNode, Ref } from "react";

export function ReplyAction({
  children,
  label,
  onClick,
  ref,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            iconOnly
            onClick={onClick}
            ref={ref}
            size="xs"
            variant="quiet"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

interface ReplyActionsProps {
  /** Where focus goes when the edit is done. */
  editRef?: Ref<HTMLButtonElement>;
  name: string;
  /** What the page calls it. The portal says "comment". */
  noun?: "comment" | "reply";
  onDelete?: () => void;
  onEdit?: () => void;
  onReply: () => void;
}

export function ReplyActions({
  editRef,
  name,
  noun = "reply",
  onDelete,
  onEdit,
  onReply,
}: ReplyActionsProps) {
  return (
    <>
      <ReplyAction label={`Reply to ${name}`} onClick={onReply}>
        <ArrowBendUpLeftIcon aria-hidden="true" />
      </ReplyAction>
      {onEdit ? (
        <ReplyAction label={`Edit this ${noun}`} onClick={onEdit} ref={editRef}>
          <PencilSimpleIcon aria-hidden="true" />
        </ReplyAction>
      ) : null}
      {onDelete ? (
        <ReplyAction
          label={`Delete this ${noun} by ${name}`}
          onClick={onDelete}
        >
          <TrashIcon aria-hidden="true" />
        </ReplyAction>
      ) : null}
    </>
  );
}

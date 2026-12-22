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
import type { ReactNode } from "react";

function ActionButton({
  children,
  label,
  onClick,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            iconOnly
            onClick={onClick}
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
  name: string;
  /** What the page calls it. The portal says "comment". */
  noun?: "comment" | "reply";
  onDelete?: () => void;
  onEdit?: () => void;
  onReply: () => void;
}

export function ReplyActions({
  name,
  noun = "reply",
  onDelete,
  onEdit,
  onReply,
}: ReplyActionsProps) {
  return (
    <>
      <ActionButton label={`Reply to ${name}`} onClick={onReply}>
        <ArrowBendUpLeftIcon aria-hidden="true" />
      </ActionButton>
      {onEdit ? (
        <ActionButton label={`Edit this ${noun}`} onClick={onEdit}>
          <PencilSimpleIcon aria-hidden="true" />
        </ActionButton>
      ) : null}
      {onDelete ? (
        <ActionButton
          label={`Delete this ${noun} by ${name}`}
          onClick={onDelete}
        >
          <TrashIcon aria-hidden="true" />
        </ActionButton>
      ) : null}
    </>
  );
}

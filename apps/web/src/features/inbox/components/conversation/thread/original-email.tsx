"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeOpenIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useState } from "react";
import { fullMomentLabel } from "@/lib/moment-label";

type MessageId = Id<"supportMessages">;
const LABEL = "View the original email";

function OriginalEmail({ messageId }: { messageId: MessageId }) {
  const original = useQuery(api.support.email.inbound.queries.getOriginal, {
    messageId,
  });

  if (original === undefined) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Original email</DialogTitle>
        </DialogHeader>
        <DialogBody role="status">
          <span className="sr-only">Loading the original email</span>
          <Skeleton aria-hidden="true" className="h-40 w-full" />
        </DialogBody>
      </>
    );
  }
  if (original === null) {
    return (
      <DialogHeader>
        <DialogTitle>Original email unavailable</DialogTitle>
        <DialogDescription>
          The full text of this email wasn’t kept.
        </DialogDescription>
      </DialogHeader>
    );
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle className="break-words">
          {original.subject || "No subject"}
        </DialogTitle>
        <DialogDescription className="break-words">
          From {original.from}, {fullMomentLabel(original.receivedAt)}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <div className="bg-well max-h-[60vh] overflow-y-auto rounded-lg p-4">
          <Text
            as="div"
            className="break-words whitespace-pre-wrap"
            mono
            size="label"
          >
            {original.fullText}
          </Text>
        </div>
      </DialogBody>
    </>
  );
}

/** What arrived, with the quotes and signatures the thread leaves out. */
export function OriginalEmailButton({ messageId }: { messageId: MessageId }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              aria-label={LABEL}
              iconOnly
              onClick={() => setIsOpen(true)}
              size="sm"
              variant="ghost"
            />
          }
        >
          <EnvelopeOpenIcon aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>{LABEL}</TooltipContent>
      </Tooltip>
      <Dialog onOpenChange={setIsOpen} open={isOpen}>
        <DialogContent className="max-w-2xl">
          {isOpen ? <OriginalEmail messageId={messageId} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

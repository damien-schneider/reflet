"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { SparkleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { PaneBlock } from "@/features/feedback/request/answer/pane-block";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";

const LONG_DRAFT = 320;

interface DraftedReplyProps {
  onUse: (text: string) => void;
  /** Left out for people who may not ask for another one. */
  onWriteAnother?: () => void;
  request: RequestDetail;
}

/** Nothing goes out from here: the draft lands in the reply field first. */
export function DraftedReply({
  onUse,
  onWriteAnother,
  request,
}: DraftedReplyProps) {
  const [showsAll, setShowsAll] = useState(false);
  const text = request.aiDraftReply;
  if (!text) {
    return null;
  }
  const name = firstNameOf(request.author);
  const isLong = text.length > LONG_DRAFT && !showsAll;
  return (
    <PaneBlock
      icon={<SparkleIcon aria-hidden="true" className="text-olive size-3.5" />}
      label={name ? `Drafted reply to ${name}` : "Drafted reply"}
    >
      <Text
        className={isLong ? "line-clamp-5" : "break-words whitespace-pre-wrap"}
      >
        {text}
      </Text>
      <div className="flex flex-wrap gap-1.5">
        <Button onClick={() => onUse(text)} variant="solid">
          Use this reply
        </Button>
        {onWriteAnother ? (
          <Button onClick={onWriteAnother} variant="ghost">
            Write another
          </Button>
        ) : null}
        {isLong ? (
          <Button onClick={() => setShowsAll(true)} variant="ghost">
            Show all
          </Button>
        ) : null}
      </div>
    </PaneBlock>
  );
}

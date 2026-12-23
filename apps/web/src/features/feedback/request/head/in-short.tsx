"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { SparkleIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

const SHORT_LENGTH = 180;

const canFold = (text: string): boolean =>
  text.length > SHORT_LENGTH || text.includes("\n");

/** What Reflet understood, for requests that were hard to read. */
export function InShort({ request }: { request: RequestDetail }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const rewrite = useMutation(api.feedback.clarification.initiateClarification);
  const text = request.aiClarification;
  if (!text) {
    return null;
  }
  const writeAgain = async () => {
    setIsWriting(true);
    try {
      await rewrite({ feedbackId: request._id });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t write the summary. Try again.")
      );
    }
    setIsWriting(false);
  };
  return (
    <section
      aria-label="In short"
      className="bg-well mt-1.5 flex flex-col gap-1.5 rounded-lg px-4 py-3"
    >
      <span className="flex items-center gap-1.5">
        <SparkleIcon aria-hidden="true" className="text-olive size-3.5" />
        <Text as="span" size="caption" tone="muted" weight="medium">
          In short, by Reflet
        </Text>
      </span>
      <Text className={isOpen ? "whitespace-pre-wrap" : "line-clamp-2"}>
        {text}
      </Text>
      <div className="-ms-2 flex gap-1">
        {canFold(text) ? (
          <Button
            aria-expanded={isOpen}
            onClick={() => setIsOpen((wasOpen) => !wasOpen)}
            size="xs"
            variant="quiet"
          >
            {isOpen ? "Show less" : "Show more"}
          </Button>
        ) : null}
        {request.role === "member" ? null : (
          <Button
            disabled={isWriting}
            focusableWhenDisabled
            onClick={writeAgain}
            size="xs"
            variant="quiet"
          >
            Write again
          </Button>
        )}
      </div>
    </section>
  );
}

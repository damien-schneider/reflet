"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@ctrl-ui/react/ui/collapsible";
import { CaretRightIcon } from "@phosphor-icons/react";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { MessageText } from "@/features/support/components/thread/message/message-text";

export type SupportMessage = FunctionReturnType<
  typeof api.support.messages.list
>[number];

/** The text. An out-of-office answer stays folded, so it never looks like news. */
export function MessageContent({
  message: { body, email },
}: {
  message: Pick<SupportMessage, "body" | "email">;
}) {
  if (body === "") {
    return null;
  }
  if (!(email?.direction === "inbound" && email.autoSubmitted)) {
    return <MessageText body={body} />;
  }
  return (
    <Collapsible>
      <CollapsibleTrigger>
        <CaretRightIcon aria-hidden="true" />
        Automatic reply
      </CollapsibleTrigger>
      <CollapsibleContent>
        <MessageText body={body} />
      </CollapsibleContent>
    </Collapsible>
  );
}

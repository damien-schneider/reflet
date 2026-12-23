import { render } from "@testing-library/react";
import { vi } from "vitest";
import { ReplyComposer } from "@/features/inbox/components/conversation/reply/reply-composer";
import {
  inboxConversation,
  testId,
} from "@/features/inbox/lib/__tests__/inbox.fixtures";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";

const ORG = testId("organizations", "org");

/** The composer of a conversation with Sofia. */
export const renderComposer = (
  id: string,
  fields: Partial<InboxConversation> = {}
) => {
  const onClose = vi.fn();
  const view = render(
    <ReplyComposer
      conversation={inboxConversation(id, {
        user: { email: "sofia@northwind.com", name: "Sofia Klein" },
        ...fields,
      })}
      key={id}
      onClose={onClose}
      onSent={vi.fn()}
      organizationId={ORG}
    />
  );
  return { ...view, onClose };
};

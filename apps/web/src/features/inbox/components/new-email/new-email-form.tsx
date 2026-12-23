"use client";

import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_SUPPORT_SUBJECT_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtom } from "jotai";
import { useId } from "react";
import { Composer } from "@/components/message/composer/composer";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { isRateLimitedError } from "@/lib/convex-error-message";
import { takeFocus } from "@/lib/take-focus";
import type { NewEmailDraft } from "@/store/inbox-drafts";
import { EMPTY_EMAIL, newEmailsAtom } from "@/store/inbox-drafts";

const missingPart = ({ subject, to }: NewEmailDraft): string | null => {
  if (!to.trim()) {
    return "Say who gets it.";
  }
  return subject.trim() ? null : "Add a subject.";
};

interface NewEmailFormProps {
  onStarted: (id: ConversationId) => void;
  organizationId: Id<"organizations">;
}

/** The draft waits in its workspace until it is sent, wherever people go. */
export function NewEmailForm({ onStarted, organizationId }: NewEmailFormProps) {
  const id = useId();
  const [emails, writeEmail] = useAtom(newEmailsAtom);
  const draft = emails[organizationId] ?? EMPTY_EMAIL;
  const change = (part: Partial<NewEmailDraft> | null) =>
    writeEmail({ change: part, organizationId });
  const start = useMutation(api.support.email.compose.startEmailConversation);

  const send = async (body: string) => {
    const missing = missingPart(draft);
    if (missing) {
      throw new ConvexError(missing);
    }
    try {
      const conversationId = await start({
        body,
        organizationId,
        subject: draft.subject,
        to: draft.to,
      });
      change(null);
      onStarted(conversationId);
    } catch (error) {
      throw isRateLimitedError(error)
        ? new ConvexError(
            "Your team has started many email conversations today. Try again tomorrow."
          )
        : error;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor={`${id}-to`}>To</FieldLabel>
        <Input
          autoComplete="off"
          id={`${id}-to`}
          onChange={(event) => change({ to: event.currentTarget.value })}
          placeholder="name@example.com"
          ref={takeFocus}
          type="email"
          value={draft.to}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-subject`}>Subject</FieldLabel>
        <Input
          id={`${id}-subject`}
          maxLength={MAX_SUPPORT_SUBJECT_LENGTH}
          onChange={(event) => change({ subject: event.currentTarget.value })}
          value={draft.subject}
        />
      </Field>
      <Composer
        audience={{
          channel: "email",
          text: "Sent from your own domain. Their answer lands in this inbox.",
        }}
        label="Message"
        onSend={({ text }) => send(text)}
        onValueChange={(body) => change({ body })}
        placeholder="Write your email…"
        sendLabel="Send email"
        value={draft.body}
      />
    </div>
  );
}

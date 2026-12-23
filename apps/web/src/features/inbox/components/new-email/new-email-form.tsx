"use client";

import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_SUPPORT_SUBJECT_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtom, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useId, useRef } from "react";
import { Composer } from "@/components/message/composer/composer";
import { isLookingAtNewEmail } from "@/features/inbox/hooks/use-inbox-location";
import { inboxQuery } from "@/features/inbox/lib/inbox-location";
import type {
  ConversationId,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";
import { isRateLimitedError } from "@/lib/convex-error-message";
import { takeFocus } from "@/lib/take-focus";
import type { NewEmailDraft } from "@/store/inbox-drafts";
import {
  EMPTY_EMAIL,
  forgetEmailAtom,
  newEmailsAtom,
} from "@/store/inbox-drafts";

const missingPart = ({ subject, to }: NewEmailDraft): string | null => {
  if (!to.trim()) {
    return "Say who gets it.";
  }
  return subject.trim() ? null : "Add a subject.";
};

interface NewEmailFormProps {
  onStarted: (id: ConversationId) => void;
  organization: InboxTeam["organization"];
}

/** Opens the conversation, unless they went on to something else meanwhile. */
function useStarted({ onStarted, organization }: NewEmailFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  return {
    formRef,
    started: (conversationId: ConversationId, to: string) => {
      if (formRef.current && isLookingAtNewEmail()) {
        onStarted(conversationId);
        return;
      }
      const href = `/dashboard/${organization.slug}/inbox${inboxQuery({ conversationId })}`;
      toast.success(`Email to ${to} sent`, {
        actionProps: { children: "Open", onClick: () => router.push(href) },
      });
    },
  };
}

/** It waits in its workspace until it is sent, wherever people go. */
function useEmailDraft(organizationId: Id<"organizations">) {
  const [emails, writeEmail] = useAtom(newEmailsAtom);
  const forgetEmail = useSetAtom(forgetEmailAtom);
  const draft = emails[organizationId] ?? EMPTY_EMAIL;
  return {
    change: (change: Partial<NewEmailDraft>) =>
      writeEmail({ change, organizationId }),
    draft,
    forget: () => forgetEmail({ organizationId, sent: draft }),
  };
}

export function NewEmailForm(props: NewEmailFormProps) {
  const organizationId = props.organization._id;
  const id = useId();
  const { formRef, started } = useStarted(props);
  const { change, draft, forget } = useEmailDraft(organizationId);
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
      started(conversationId, draft.to.trim());
    } catch (error) {
      throw isRateLimitedError(error)
        ? new ConvexError(
            "Your team has started many email conversations today. Try again tomorrow."
          )
        : error;
    }
  };

  return (
    <div className="flex flex-col gap-4" ref={formRef}>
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
        onSent={forget}
        onValueChange={(body) => change({ body })}
        placeholder="Write your email…"
        sendLabel="Send email"
        value={draft.body}
      />
    </div>
  );
}

"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { isValidEmail } from "@reflet/backend/convex/shared/validators";
import { useMutation } from "convex/react";
import { useAtom } from "jotai";
import { useRef, useState } from "react";
import { Composer } from "@/components/message/composer/composer";
import type { TextRest } from "@/components/message/composer/use-composer";
import { ReplyToField } from "@/features/support/components/desk/reply-to-field";
import { DraftFiles } from "@/features/support/components/thread/draft-files";
import { useDraftFiles } from "@/features/support/hooks/use-draft-files";
import { useGuestSession } from "@/features/support/hooks/use-guest-session";
import { topicOf } from "@/features/support/lib/customer-words";
import { ATTACHMENT_ACCEPT } from "@/features/support/lib/draft-files";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { contactDraftsAtom, contactEmailsAtom } from "@/store/portal-drafts";

export interface SupportTeam {
  _id: Id<"organizations">;
  name: string;
  slug: string;
}

interface ContactFormProps {
  /** Whoever is signed in, null for a visitor, undefined until we know. */
  account: string | null | undefined;
  onStarted: (conversationId: Id<"supportConversations">) => void;
  team: SupportTeam;
}

function useReplyAddress({ account, team: { _id, slug } }: ContactFormProps) {
  const guest = useGuestSession(slug);
  const [{ [_id]: typed = null }, setEmails] = useAtom(contactEmailsAtom);
  const setTyped = (email: string) =>
    setEmails((emails) => ({ ...emails, [_id]: email }));
  const inputRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // The team writes back to an account, whatever was typed before signing in.
  const value = account ?? typed ?? guest.guestEmail ?? "";
  return {
    /** False when there is nowhere to write back to yet. */
    check: () => {
      if (account === undefined) {
        return false;
      }
      if (account !== null || isValidEmail(value.trim())) {
        return true;
      }
      setProblem("Enter your email so the team can reply.");
      inputRef.current?.focus();
      return false;
    },
    field: {
      inputRef,
      isSettled:
        account !== null || (guest.guestEmail !== null && typed === null),
      onChange: (email: string) => {
        setProblem(null);
        setTyped(email);
      },
      onEdit:
        account === null
          ? () => {
              setTyped(value);
              inputRef.current?.focus();
            }
          : undefined,
      problem: account === null ? problem : null,
      value,
    },
    guest,
    /** They told us now, so next time it is known. One typed since stays. */
    remember: (email: string) => {
      guest.saveGuestSession(email);
      setEmails(({ [_id]: current = null, ...others }) =>
        current === null || current === typed
          ? others
          : { ...others, [_id]: current }
      );
    },
    value,
  };
}

/** What they wrote waits for them, by workspace. */
function useMessageDraft(id: SupportTeam["_id"]) {
  const [drafts, setDraft] = useAtom(contactDraftsAtom);
  const write = (text: string | TextRest) => setDraft({ id, text });
  return { onSent: write, onValueChange: write, value: drafts[id] ?? "" };
}

/** The first message to a team. No account and no subject line needed. */
export function ContactForm(props: ContactFormProps) {
  const { account, onStarted, team } = props;
  const create = useMutation(api.support.conversations.create);
  const leaveSignal = useLeaveSignal();
  const draft = useMessageDraft(team._id);
  const address = useReplyAddress(props);
  const { guest } = address;
  const isGuest = account === null;
  const files = useDraftFiles({
    credential: isGuest
      ? () => ({ guestId: guest.ensureGuestId(), kind: "guest" })
      : undefined,
    organizationId: team._id,
  });

  const send = async (text: string) => {
    if (!address.check()) {
      return false;
    }
    const signal = leaveSignal();
    const email = address.value.trim();
    const conversationId = await create({
      attachments: await files.finishUploads(),
      initialMessage: text,
      organizationId: team._id,
      subject: topicOf(text) || undefined,
      ...(isGuest ? { guestEmail: email, guestId: guest.ensureGuestId() } : {}),
    });
    if (isGuest) {
      address.remember(email);
    }
    files.clear();
    if (!signal.aborted) {
      onStarted(conversationId);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <ReplyToField {...address.field} />
      <div className="flex flex-col gap-2">
        <Text aria-hidden="true" as="span" weight="medium">
          Message
        </Text>
        <Composer
          accept={ATTACHMENT_ACCEPT}
          attachments={
            files.files.length > 0 ? (
              <DraftFiles files={files.files} onRemove={files.remove} />
            ) : undefined
          }
          audience={{
            channel: "team",
            text: `Only you and ${team.name}’s team can see this.`,
          }}
          hasAttachments={files.files.length > 0}
          isRoomy
          label="Message"
          onFiles={files.add}
          onSend={({ text }) => send(text)}
          placeholder="What do you need help with?"
          sendLabel="Send message"
          {...draft}
        />
      </div>
    </div>
  );
}

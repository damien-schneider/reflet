"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { TextMenu } from "@/components/list/text-menu";
import { useSendInvites } from "@/features/members/hooks/use-send-invites";
import {
  emailsProblem,
  splitEmails,
} from "@/features/members/lib/invite-emails";
import type { GivenRole } from "@/features/members/lib/member-access";
import { ROLE_OPTIONS } from "@/features/members/lib/member-access";

const ERROR_ID = "invite-error";
const HINT_ID = "invite-hint";

interface InviteFormProps {
  canInviteAdmins: boolean;
  /** What happens next, under the field. */
  hint: string;
  organizationId: Id<"organizations">;
}

/** One address, or a whole team pasted at once. */
export function InviteForm({
  canInviteAdmins,
  hint,
  organizationId,
}: InviteFormProps) {
  const { isSending, send } = useSendInvites(organizationId);
  const [text, setText] = useState("");
  const [role, setRole] = useState<GivenRole>("member");
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async () => {
    const emails = splitEmails(text);
    const typo = emailsProblem(emails);
    setProblem(typo);
    if (typo || isSending) {
      return;
    }
    const result = await send(emails, role);
    setText(result.unsent.join(", "));
    setProblem(result.problem);
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Field invalid={problem !== null}>
        <FieldLabel htmlFor="invite-emails">Invite people</FieldLabel>
        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
          <div className="min-w-0 flex-1 max-sm:basis-full">
            <Input
              aria-describedby={problem ? ERROR_ID : HINT_ID}
              autoCapitalize="none"
              autoComplete="off"
              id="invite-emails"
              inputMode="email"
              onChange={(event) => {
                setText(event.target.value);
                setProblem(null);
              }}
              placeholder="Email addresses, separated by commas"
              spellCheck={false}
              value={text}
            />
          </div>
          {canInviteAdmins ? (
            <TextMenu
              label="Role"
              onValueChange={setRole}
              options={ROLE_OPTIONS}
              value={role}
            />
          ) : null}
          <Button
            disabled={isSending}
            focusableWhenDisabled
            type="submit"
            variant="solid"
          >
            {isSending ? <Spinner aria-hidden="true" size="xs" /> : null}
            Send invite
          </Button>
        </div>
        {problem ? (
          <FieldError id={ERROR_ID} match role="alert">
            {problem}
          </FieldError>
        ) : (
          <FieldDescription id={HINT_ID}>{hint}</FieldDescription>
        )}
      </Field>
    </form>
  );
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckCircleIcon } from "@phosphor-icons/react";
import type { FormEvent } from "react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface EmailSubscribeFormProps {
  /** The address we already know, when somebody is signed in. */
  defaultEmail?: string;
  onSubscribe: (email: string) => Promise<unknown>;
  /** What happens next. An address nobody confirmed yet gets nothing. */
  successMessage?: (email: string) => string;
}

export const CHECK_YOUR_INBOX = (email: string): string =>
  `Open the email we sent to ${email} and confirm. Then you’re on the list.`;

/** One address, one button, and the truth about what comes next. */
export function EmailSubscribeForm({
  defaultEmail = "",
  onSubscribe,
  successMessage = CHECK_YOUR_INBOX,
}: EmailSubscribeFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = email.trim();
    setProblem(null);
    setIsSending(true);
    try {
      await onSubscribe(address);
      setSentTo(address);
    } catch (error) {
      setProblem(
        convexErrorMessage(
          error,
          "That didn’t go through. Check the address and try again."
        )
      );
    }
    setIsSending(false);
  };

  if (sentTo !== null) {
    return (
      <div className="flex items-start gap-2" role="status">
        <CheckCircleIcon
          aria-hidden="true"
          className="text-olive mt-0.5 size-4.5 shrink-0"
        />
        <Text as="p" className="min-w-0 break-words" size="label">
          {successMessage(sentTo)}
        </Text>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={subscribe}>
      <Field invalid={problem !== null}>
        <FieldLabel>Your email</FieldLabel>
        <Input
          autoComplete="email"
          inputMode="email"
          name="email"
          onChange={(event) => setEmail(event.currentTarget.value)}
          placeholder="you@company.com"
          readOnly={isSending}
          required
          size="lg"
          type="email"
          value={email}
        />
        {problem ? <FieldError match>{problem}</FieldError> : null}
      </Field>
      <Button
        aria-busy={isSending || undefined}
        disabled={isSending}
        focusableWhenDisabled
        size="lg"
        type="submit"
        variant="solid"
      >
        {isSending ? "Subscribing" : "Subscribe"}
      </Button>
    </form>
  );
}

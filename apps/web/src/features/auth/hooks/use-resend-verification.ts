"use client";

import { useEffect, useState } from "react";
import { sendVerificationLink } from "@/features/auth/lib/auth-emails";
import { withPending } from "@/lib/with-pending";

/** Long enough for the first email to arrive. */
const WAIT_SECONDS = 30;
const SECOND_MS = 1000;

interface ResendResult {
  isError: boolean;
  text: string;
}

/** Sends the verification link again, at most twice a minute. */
export function useResendVerification(redirectTo: string | undefined) {
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<ResendResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft === 0) {
      return;
    }
    const timer = setTimeout(
      () => setSecondsLeft((left) => left - 1),
      SECOND_MS
    );
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const resend = async (email: string) => {
    setResult(null);
    const failure = await withPending(setIsSending, () =>
      sendVerificationLink({ email, redirectTo })
    );
    setResult({
      isError: failure !== null,
      text: failure ?? `Sent to ${email}`,
    });
    if (!failure) {
      setSecondsLeft(WAIT_SECONDS);
    }
  };

  return { isSending, resend, result, secondsLeft };
}

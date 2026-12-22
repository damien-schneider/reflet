"use client";

import { useEffect, useState } from "react";
import { authErrorMessage } from "@/features/auth/lib/auth-errors";
import { authClient } from "@/lib/auth-client";

/** Long enough for the first email to arrive. */
const WAIT_SECONDS = 30;
const SECOND_MS = 1000;
const SEND_FAILED =
  "Couldn’t send the email. Check your connection and try again.";

interface ResendResult {
  isError: boolean;
  text: string;
}

/** Sends the verification link again, at most twice a minute. */
export function useResendVerification() {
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
    setIsSending(true);
    setResult(null);
    try {
      const { error } = await authClient.sendVerificationEmail({
        callbackURL: "/auth/verify-email",
        email,
      });
      if (error) {
        setResult({
          isError: true,
          text: authErrorMessage(error, SEND_FAILED),
        });
      } else {
        setResult({
          isError: false,
          text: `Sent to ${email}.`,
        });
        setSecondsLeft(WAIT_SECONDS);
      }
    } catch {
      setResult({ isError: true, text: SEND_FAILED });
    }
    setIsSending(false);
  };

  return { isSending, resend, result, secondsLeft };
}

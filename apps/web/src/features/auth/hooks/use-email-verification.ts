"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

type Verification = "checking" | "failed" | "verified";

/** Links in emails verify on the server and come back here with an error or nothing. */
export function useEmailVerification({
  error,
  token,
}: {
  error: string | null;
  token: string | null;
}): Verification {
  const [answer, setAnswer] = useState<Verification>("checking");

  useEffect(() => {
    if (error || !token) {
      return;
    }
    authClient
      .verifyEmail({ query: { token } })
      .then((result) => setAnswer(result.error ? "failed" : "verified"))
      .catch(() => setAnswer("failed"));
  }, [error, token]);

  if (error) {
    return "failed";
  }
  return token ? answer : "verified";
}

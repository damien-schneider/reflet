"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useConvex } from "convex/react";
import { useState } from "react";

export type AuthStep = "email" | "password" | "create";

const LOOKUP_FAILED =
  "Couldn’t check this email. Check your connection and try again.";

interface AuthSteps {
  /** Which way the last step went. 0 before the first one. */
  direction: -1 | 0 | 1;
  email: string;
  /** Finds out whether this person has an account. Answers why it could not. */
  goOn: (email: string) => Promise<string | null>;
  startOver: () => void;
  step: AuthStep;
}

/** Email first: whether to sign in or to create an account follows from it. */
export function useAuthSteps(defaultEmail = ""): AuthSteps {
  const convex = useConvex();
  const [email, setEmail] = useState(defaultEmail);
  const [{ direction, step }, setPosition] = useState<
    Pick<AuthSteps, "direction" | "step">
  >({ direction: 0, step: "email" });

  const goOn = async (typedEmail: string) => {
    try {
      const { exists } = await convex.query(api.auth.helpers.checkEmailExists, {
        email: typedEmail,
      });
      setEmail(typedEmail);
      setPosition({ direction: 1, step: exists ? "password" : "create" });
      return null;
    } catch {
      return LOOKUP_FAILED;
    }
  };

  const startOver = () => setPosition({ direction: -1, step: "email" });

  return { direction, email, goOn, startOver, step };
}

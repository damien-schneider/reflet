"use client";

import { env } from "@reflet/env/web";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendVerificationLink } from "@/features/auth/lib/auth-emails";
import {
  authErrorMessage,
  isUnverified,
} from "@/features/auth/lib/auth-errors";
import type { NewAccountForm } from "@/features/auth/lib/auth-schemas";
import { authPath } from "@/features/auth/lib/auth-trip";
import { capture } from "@/lib/analytics";
import { authClient } from "@/lib/auth-client";

const FIRST_PAGE = "/pending-invitations";
const NO_ANSWER = "Check your connection and try again.";

export interface CredentialsOptions {
  email: string;
  /** Only where the form is a dialog over a page: closes it before we go on. */
  onLeave?: () => void;
  /** A path on this site, already checked. */
  redirectTo?: string;
}

function useNextPage({ email, onLeave, redirectTo }: CredentialsOptions) {
  const router = useRouter();
  return {
    /** Signed in. Back skips the form, but not the page behind a dialog. */
    enter: () => {
      const path = redirectTo ?? FIRST_PAGE;
      if (onLeave) {
        onLeave();
        router.push(path);
        return;
      }
      router.replace(path);
    },
    openInbox: () => {
      onLeave?.();
      router.push(authPath("check-email", { email, redirectTo }));
    },
  };
}

/** Signs someone in, or creates their account, and takes them on. */
export function useCredentials(options: CredentialsOptions) {
  const { email, redirectTo } = options;
  const { enter, openInbox } = useNextPage(options);
  const [error, setError] = useState<string | null>(null);
  const trip = { email, redirectTo };

  /** Signing in sends no email by itself, and the first link works for an hour. */
  const askToVerify = async () => {
    const failure = await sendVerificationLink(trip);
    if (failure) {
      setError(`This email is not verified yet. ${failure}`);
      return;
    }
    openInbox();
  };

  const signIn = async (password: string) => {
    setError(null);
    try {
      const { error: refusal } = await authClient.signIn.email({
        email,
        password,
      });
      if (!refusal) {
        capture("sign_in_completed", { method: "email" });
        enter();
        return;
      }
      if (isUnverified(refusal)) {
        await askToVerify();
        return;
      }
      setError(authErrorMessage(refusal, `Couldn’t sign you in. ${NO_ANSWER}`));
    } catch {
      setError(`Couldn’t sign you in. ${NO_ANSWER}`);
    }
  };

  const createAccount = async ({ name, password }: NewAccountForm) => {
    setError(null);
    const failed = `Couldn’t create your account. ${NO_ANSWER}`;
    try {
      const { error: refusal } = await authClient.signUp.email({
        callbackURL: authPath("verify-email", trip),
        email,
        name,
        password,
      });
      if (refusal) {
        setError(authErrorMessage(refusal, failed));
        return;
      }
      capture("sign_up_completed", { method: "email" });
      if (env.NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION === "true") {
        enter();
      } else {
        openInbox();
      }
    } catch {
      setError(failed);
    }
  };

  return { createAccount, error, signIn };
}

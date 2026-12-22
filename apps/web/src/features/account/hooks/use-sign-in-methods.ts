"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

export type SignInMethods = "loading" | "password" | "social-only";

const PASSWORD_PROVIDER = "credential";

async function loadSignInMethods(): Promise<SignInMethods> {
  try {
    const { data } = await authClient.listAccounts();
    const accounts = data ?? [];
    const hasPassword = accounts.some(
      ({ providerId }) => providerId === PASSWORD_PROVIDER
    );
    return accounts.length > 0 && !hasPassword ? "social-only" : "password";
  } catch {
    return "password";
  }
}

/** Whether the account can sign in with a password. When unknown, it can. */
export function useSignInMethods(): SignInMethods {
  const [methods, setMethods] = useState<SignInMethods>("loading");

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      const loaded = await loadSignInMethods();
      if (isCurrent) {
        setMethods(loaded);
      }
    };
    load();
    return () => {
      isCurrent = false;
    };
  }, []);

  return methods;
}

"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { useEffect, useState } from "react";
import { GithubMark } from "@/components/brand/github-mark";
import { GoogleMark } from "@/components/brand/google-mark";
import { Notice } from "@/components/state/notice";
import { authErrorMessage } from "@/features/auth/lib/auth-errors";
import { authPath } from "@/features/auth/lib/auth-trip";
import { capture } from "@/lib/analytics";
import { authClient } from "@/lib/auth-client";

const PROVIDERS = [
  {
    icon: <GoogleMark />,
    id: "google",
    name: "Google",
  },
  {
    icon: <GithubMark />,
    id: "github",
    name: "GitHub",
  },
] as const;

type Provider = (typeof PROVIDERS)[number];

function useSocialSignIn(redirectTo: string | undefined) {
  const [pendingId, setPendingId] = useState<Provider["id"] | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Back from Google without signing in: the browser restores the page as it was. */
  useEffect(() => {
    const release = () => setPendingId(null);
    window.addEventListener("pageshow", release);
    return () => window.removeEventListener("pageshow", release);
  }, []);

  const signInWith = async ({ id, name }: Provider) => {
    const failed = `Couldn’t reach ${name}. Try again, or use your email.`;
    setPendingId(id);
    setError(null);
    capture("sign_in_completed", { method: id });
    try {
      const result = await authClient.signIn.social({
        callbackURL: redirectTo ?? "/dashboard",
        errorCallbackURL: authPath("sign-in", { redirectTo }),
        provider: id,
      });
      if (result?.error) {
        setError(authErrorMessage(result.error, failed));
        setPendingId(null);
      }
    } catch {
      setError(failed);
      setPendingId(null);
    }
  };

  return { error, pendingId, signInWith };
}

export function SocialProviders({ redirectTo }: { redirectTo?: string }) {
  const { error, pendingId, signInWith } = useSocialSignIn(redirectTo);

  return (
    <div className="flex flex-col gap-2">
      {PROVIDERS.map((provider) => (
        <Button
          className="w-full"
          disabled={pendingId !== null}
          focusableWhenDisabled
          key={provider.id}
          onClick={() => signInWith(provider)}
          size="lg"
          type="button"
          variant="surface"
        >
          {pendingId === provider.id ? (
            <Spinner aria-hidden="true" data-icon="inline-start" size="xs" />
          ) : (
            provider.icon
          )}
          {`Continue with ${provider.name}`}
        </Button>
      ))}
      <div className="empty:-mt-2" role="alert">
        {error ? <Notice tone="error">{error}</Notice> : null}
      </div>
    </div>
  );
}

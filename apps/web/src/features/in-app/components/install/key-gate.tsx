"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import Link from "next/link";
import { Notice } from "@/components/state/notice";
import type { InstallKey } from "@/features/in-app/hooks/use-install-key";

interface KeyGateProps {
  /** What needs the key. */
  children: (publicKey: string) => React.ReactNode;
  installKey: InstallKey;
  keysHref: string;
}

/** Code with a real key in it, or why there is none to put in. */
export function KeyGate({ children, installKey, keysHref }: KeyGateProps) {
  if (installKey.state === "member") {
    return (
      <Notice>
        Read only. The setup needs a public key, and only admins see the keys.
        Ask one of them to copy the prompt from this page.
      </Notice>
    );
  }
  if (installKey.state === "loading") {
    return (
      <div className="flex flex-col gap-3" role="status">
        <span className="sr-only">Preparing the setup</span>
        <Skeleton className="h-33 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }
  if (installKey.state === "failed") {
    return (
      <Notice
        action={
          <ButtonLink render={<Link href={keysHref} />} variant="surface">
            Create a key
          </ButtonLink>
        }
        tone="error"
      >
        The setup needs a public key, and Reflet couldn’t create one.
      </Notice>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {installKey.state === "off" ? (
        <Notice
          action={
            <ButtonLink render={<Link href={keysHref} />} variant="surface">
              Open Keys
            </ButtonLink>
          }
          tone="limit"
        >
          {installKey.apiKey.name} is off, so the widget is refused. Turn it on
          first.
        </Notice>
      ) : null}
      {children(installKey.apiKey.publicKey)}
    </div>
  );
}

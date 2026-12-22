"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { GithubLogo } from "@phosphor-icons/react";
import Link from "next/link";
import { useGitHubConnect } from "@/features/github/hooks/use-github-connect";

interface ConnectActionsProps {
  isCentered?: boolean;
  label: string;
}

/** To GitHub and back. Admins only. */
export function ConnectActions({
  isCentered = false,
  label,
}: ConnectActionsProps) {
  const connect = useGitHubConnect();
  const content = (
    <>
      <GithubLogo aria-hidden="true" />
      {label}
    </>
  );

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        isCentered && "justify-center"
      )}
    >
      {connect.href ? (
        <ButtonLink
          onClick={connect.track}
          render={<Link href={connect.href} />}
          variant="solid"
        >
          {content}
        </ButtonLink>
      ) : (
        <Button disabled focusableWhenDisabled variant="solid">
          {content}
        </Button>
      )}
      {connect.anotherAccountHref ? (
        <ButtonLink
          onClick={connect.track}
          render={<Link href={connect.anotherAccountHref} />}
          variant="ghost"
        >
          Use another GitHub account
        </ButtonLink>
      ) : null}
    </div>
  );
}

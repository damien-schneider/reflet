"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { GithubMark } from "@/components/brand/github-mark";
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
      <GithubMark />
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
        <ButtonLink href={connect.href} onClick={connect.track} variant="solid">
          {content}
        </ButtonLink>
      ) : (
        <Button disabled focusableWhenDisabled variant="solid">
          {content}
        </Button>
      )}
      {connect.anotherAccountHref ? (
        <ButtonLink
          href={connect.anotherAccountHref}
          onClick={connect.track}
          variant="ghost"
        >
          Use another GitHub account
        </ButtonLink>
      ) : null}
    </div>
  );
}

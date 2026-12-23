"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Notice } from "@/components/state/notice";
import { useAllowHost } from "@/features/in-app/hooks/use-allow-host";

/** A site the key turned away, fixed where people wait for it to work. */
export function RefusedHostNotice({ host }: { host: string }) {
  const allow = useAllowHost(host);
  return (
    <Notice
      action={
        allow ? (
          <Button onClick={allow} variant="surface">
            Allow this domain
          </Button>
        ) : undefined
      }
      tone="limit"
    >
      {host} was refused, because it isn’t on the allowed domains of a key.
    </Notice>
  );
}

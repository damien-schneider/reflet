"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";

const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

/**
 * Closing the tab with unsaved edits asks first. Going to another page does
 * not: the edits stay in the draft, and a toast offers the way back to them.
 */
export function useLeaveGuard({
  isDirty,
  name,
}: {
  isDirty: boolean;
  /** What is not saved, e.g. "Portal changes". */
  name: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty]);

  const offerWayBack = useEffectEvent(() => {
    if (isDirty && window.location.pathname !== pathname) {
      toast(`${name} aren’t live yet`, {
        actionProps: {
          children: "Go back",
          onClick: () => router.push(pathname),
        },
      });
    }
  });

  useEffect(() => () => offerWayBack(), []);
}

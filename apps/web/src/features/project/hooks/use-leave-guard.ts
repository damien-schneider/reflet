"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { SettingsDraft } from "@/features/project/hooks/use-settings-draft";
import { useDeparture } from "@/hooks/use-departure";

const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

/** Tells somebody on another page that their edits wait on this one, and why. */
export function useWayBack(name: string): (reason?: string) => void {
  const router = useRouter();
  const pathname = usePathname();
  return (reason) => {
    toast(`${name} aren’t live yet`, {
      actionProps: {
        children: "Go back",
        onClick: () => router.push(pathname),
      },
      description: reason,
    });
  };
}

/**
 * Closing the tab with unsaved edits asks first. Going to another page does
 * not: the edits stay in the draft, and a toast offers the way back to them.
 * A save that is on its way reports by itself how it ended.
 */
export function useLeaveGuard({
  isDirty,
  name,
  status,
}: Pick<SettingsDraft<object>, "isDirty" | "name" | "status">) {
  const offerWayBack = useWayBack(name);
  useDeparture(isDirty && status !== "saving", offerWayBack);

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty]);
}

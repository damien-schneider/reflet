"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { usePathname, useRouter } from "next/navigation";
import { editReleaseHref } from "@/features/changelog/lib/releases/release-links";
import { chosenAddress } from "@/lib/departure";

/**
 * The first save gives the page of a new release its address. Somebody who
 * left meanwhile hears where the draft is, and their next page keeps its own.
 */
export function useCreatedRelease(orgSlug: string) {
  const router = useRouter();
  const pathname = usePathname();
  return (id: Id<"releases">): void => {
    const href = editReleaseHref(orgSlug, id);
    if (chosenAddress().pathname === pathname) {
      const { search } = window.location;
      window.history.replaceState(null, "", `${href}${search}`);
      return;
    }
    toast.success("Your release is saved as a draft", {
      actionProps: { children: "Open", onClick: () => router.push(href) },
    });
  };
}

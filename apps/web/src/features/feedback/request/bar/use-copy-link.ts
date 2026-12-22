"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";

/** The address of the page, for a colleague. */
export function useCopyLink() {
  const { copy, state } = useCopyFeedback();
  const copyLink = async () => {
    try {
      await copy(window.location.href);
    } catch {
      toast.error("Couldn’t copy it. Copy the address from your browser.");
    }
  };
  return { copyLink, state };
}

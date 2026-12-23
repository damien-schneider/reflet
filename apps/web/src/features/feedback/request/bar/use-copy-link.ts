"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { LINK_NOT_COPIED } from "@/lib/copy-link";

/** The address of the page, for a colleague. */
export function useCopyLink() {
  const { copy, state } = useCopyFeedback();
  const copyLink = async () => {
    try {
      await copy(window.location.href);
    } catch {
      toast.error(LINK_NOT_COPIED);
    }
  };
  return { copyLink, state };
}

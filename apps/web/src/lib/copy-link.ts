import { toast } from "@ctrl-ui/react/ui/toast";

export const LINK_NOT_COPIED =
  "Couldn’t copy the link. Copy it from the address bar.";

/** Puts a link on the clipboard and says so. */
export async function copyLink(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    toast.error(LINK_NOT_COPIED);
  }
}

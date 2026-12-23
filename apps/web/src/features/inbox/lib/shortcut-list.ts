import type { ShortcutGroup } from "@/store/page-shortcuts";

/** What the "?" sheet says about the inbox. */
export const INBOX_SHORTCUTS: ShortcutGroup = {
  shortcuts: [
    { keys: ["J", "K"], label: "Next and previous", link: "or" },
    { keys: ["R"], label: "Write a reply" },
    { keys: ["N"], label: "Write a note" },
    { keys: ["A"], label: "Choose an owner" },
    { keys: ["E"], label: "Close the conversation" },
    {
      keys: ["Ctrl", "Shift", "Enter"],
      label: "Send the reply and close",
      link: "with",
    },
    { keys: ["U"], label: "Mark as unread" },
    { keys: ["C"], label: "Write an email" },
    { keys: ["/"], label: "Search conversations" },
  ],
  title: "Inbox",
};

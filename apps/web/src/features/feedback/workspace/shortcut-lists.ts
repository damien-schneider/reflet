import type { Shortcut, ShortcutGroup } from "@/store/page-shortcuts";

/** What the "?" sheet says about the pages of Feedback. */
const LIST_WALK: readonly Shortcut[] = [
  { keys: ["J", "K"], label: "Next and previous", link: "or" },
  { keys: ["Enter"], label: "Open the request" },
];
const LIST_REST: readonly Shortcut[] = [
  { keys: ["S"], label: "Change the stage" },
  { keys: ["X"], label: "Select" },
  { keys: ["N"], label: "New request" },
  { keys: ["/"], label: "Search this list" },
];

/** Only admins choose an owner, so nobody else reads about it. */
const CHOOSE_OWNER: Shortcut = { keys: ["A"], label: "Choose an owner" };

export const LIST_SHORTCUTS = {
  admin: {
    shortcuts: [...LIST_WALK, CHOOSE_OWNER, ...LIST_REST],
    title: "Requests",
  },
  member: { shortcuts: [...LIST_WALK, ...LIST_REST], title: "Requests" },
} satisfies Record<string, ShortcutGroup>;

const REQUEST_WALK: readonly Shortcut[] = [
  { keys: ["J", "K"], label: "Next and previous", link: "or" },
  { keys: ["R"], label: "Write a reply" },
];
const BACK: Shortcut = { keys: ["Esc"], label: "Back to the list" };

export const REQUEST_SHORTCUTS = {
  admin: {
    shortcuts: [
      ...REQUEST_WALK,
      { keys: ["S"], label: "Change the stage" },
      CHOOSE_OWNER,
      { keys: ["E"], label: "Edit the request" },
      BACK,
    ],
    title: "This request",
  },
  member: { shortcuts: [...REQUEST_WALK, BACK], title: "This request" },
} satisfies Record<string, ShortcutGroup>;

const QUEUE_WALK: Shortcut = {
  keys: ["J", "K"],
  label: "Next and previous",
  link: "or",
};

export const REVIEW_SHORTCUTS = {
  admin: {
    shortcuts: [
      QUEUE_WALK,
      { keys: ["A"], label: "Approve" },
      { keys: ["P"], label: "Keep private" },
      { keys: ["R"], label: "Reject" },
      BACK,
    ],
    title: "Review",
  },
  member: { shortcuts: [QUEUE_WALK, BACK], title: "Review" },
} satisfies Record<string, ShortcutGroup>;

export const COMPARE_SHORTCUTS: ShortcutGroup = {
  shortcuts: [QUEUE_WALK, BACK],
  title: "Similar requests",
};

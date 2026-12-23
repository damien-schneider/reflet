import type { Shortcut, ShortcutGroup } from "@/store/page-shortcuts";

/** What the "?" sheet says about the pages of Feedback. */
const WALK: Shortcut = {
  keys: ["J", "K"],
  label: "Next and previous",
  link: "or",
};
const BACK: Shortcut = { keys: ["Esc"], label: "Back to the list" };

const LIST_WALK: readonly Shortcut[] = [
  WALK,
  { keys: ["Enter"], label: "Open the request" },
];
const LIST_REST: readonly Shortcut[] = [
  { keys: ["S"], label: "Change the stage" },
  { keys: ["X"], label: "Select, to change several at once" },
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

interface RequestKeys {
  canEdit: boolean;
  /** Only somebody who came from the list has a next and a previous one. */
  hasNeighbours: boolean;
  isAdmin: boolean;
  isMerged: boolean;
}

/** Only the keys that do something on this request. */
export const requestShortcuts = ({
  canEdit,
  hasNeighbours,
  isAdmin,
  isMerged,
}: RequestKeys): ShortcutGroup => ({
  shortcuts: [
    ...(hasNeighbours ? [WALK] : []),
    ...(isMerged
      ? []
      : [
          { keys: ["R"], label: "Write a reply" },
          { keys: ["S"], label: "Change the stage" },
        ]),
    ...(isAdmin && !isMerged ? [CHOOSE_OWNER] : []),
    ...(canEdit ? [{ keys: ["E"], label: "Edit the request" }] : []),
    BACK,
  ],
  title: "This request",
});

export const REVIEW_SHORTCUTS = {
  admin: {
    shortcuts: [
      WALK,
      { keys: ["A"], label: "Approve" },
      { keys: ["P"], label: "Keep private" },
      { keys: ["R"], label: "Reject" },
      BACK,
    ],
    title: "Review",
  },
  member: { shortcuts: [WALK, BACK], title: "Review" },
} satisfies Record<string, ShortcutGroup>;

export const COMPARE_SHORTCUTS: ShortcutGroup = {
  shortcuts: [WALK, BACK],
  title: "Similar requests",
};

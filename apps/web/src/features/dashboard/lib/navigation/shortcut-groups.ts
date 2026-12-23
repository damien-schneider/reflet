import type { Section } from "@/features/dashboard/lib/navigation/sections";
import type { ShortcutGroup } from "@/store/page-shortcuts";

const goTo = (sections: readonly Section[]): ShortcutGroup => ({
  shortcuts: sections.map(({ goKey, label }) => ({
    keys: ["G", goKey.toUpperCase()],
    label,
  })),
  title: "Go to",
});

const anywhere = (modifier: string): ShortcutGroup => ({
  shortcuts: [
    { keys: [modifier, "K"], label: "Search and actions", link: "with" },
    { keys: ["?"], label: "This list" },
    { keys: ["Esc"], label: "Close what is open" },
  ],
  title: "Anywhere",
});

/** The keys of the page first: they are what somebody looked for. */
export const shortcutGroups = (
  pageGroups: readonly ShortcutGroup[],
  sections: readonly Section[],
  modifier: string
): ShortcutGroup[] =>
  [...pageGroups, goTo(sections), anywhere(modifier)].filter(
    ({ shortcuts }) => shortcuts.length > 0
  );

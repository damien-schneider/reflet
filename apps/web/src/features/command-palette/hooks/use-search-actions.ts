import {
  ChatTeardropText,
  Keyboard,
  Lifebuoy,
  SquaresFour,
} from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useAtomValue, useSetAtom } from "jotai";
import { themeIcons, themeLabels, themes } from "@/components/ui/theme-options";
import { useThemeToggle } from "@/components/ui/theme-toggle";
import {
  actionItem,
  docsAction,
  workspaceActions,
} from "@/features/command-palette/lib/rows/action-rows";
import type { Findable } from "@/features/command-palette/lib/rows/page-rows";
import { useRefletDesk } from "@/features/dashboard/hooks/use-reflet-desk";
import { feedbackTriggerAtom } from "@/features/dashboard/store/feedback-trigger";
import {
  createWorkspaceOpenAtom,
  refletSupportOpenAtom,
  shortcutSheetOpenAtom,
} from "@/store/dashboard-atoms";

const useThemeActions = (): Findable[] => {
  const { currentTheme, setTheme } = useThemeToggle();
  return themes
    .filter((theme) => theme !== currentTheme)
    .map((theme) =>
      actionItem({
        icon: themeIcons[theme],
        id: `theme-${theme}`,
        keywords: ["appearance", "color scheme", "mode"],
        target: { kind: "action", run: () => setTheme(theme) },
        title: `Use the ${themeLabels[theme].toLowerCase()} theme`,
        verb: "Switch theme",
      })
    );
};

const useHelpActions = (): Findable[] => {
  const { desk } = useRefletDesk();
  const feedbackTrigger = useAtomValue(feedbackTriggerAtom);
  const setSupportOpen = useSetAtom(refletSupportOpenAtom);
  const setShortcutsOpen = useSetAtom(shortcutSheetOpenAtom);
  const help = [
    docsAction,
    actionItem({
      icon: Keyboard,
      id: "shortcuts",
      keywords: ["keys", "hotkeys"],
      target: { kind: "action", run: () => setShortcutsOpen(true) },
      title: "Keyboard shortcuts",
    }),
  ];
  if (desk) {
    help.push(
      actionItem({
        icon: Lifebuoy,
        id: "support",
        keywords: ["help", "question", "bug", "contact"],
        target: { kind: "action", run: () => setSupportOpen(true) },
        title: `Contact ${desk.name} support`,
      })
    );
  }
  if (feedbackTrigger) {
    help.push(
      actionItem({
        icon: ChatTeardropText,
        id: "reflet-feedback",
        keywords: ["idea", "suggest"],
        target: { kind: "action", run: feedbackTrigger.onClick },
        title: "Give feedback to Reflet",
      })
    );
  }
  return help;
};

/** Everything you can do from the search dialog, wherever you are. */
export const useSearchActions = (
  org: MemberOrganization | undefined
): Findable[] => {
  const setCreateOpen = useSetAtom(createWorkspaceOpenAtom);
  const themeActions = useThemeActions();
  const helpActions = useHelpActions();
  const create = actionItem({
    icon: SquaresFour,
    id: "create-workspace",
    keywords: ["new", "organization", "product"],
    target: { kind: "action", run: () => setCreateOpen(true) },
    title: "Create a workspace",
    verb: "Start",
  });
  return [
    ...(org ? workspaceActions(org) : []),
    create,
    ...themeActions,
    ...helpActions,
  ];
};

import {
  BookOpen,
  Globe,
  NotePencil,
  Plus,
  UserPlus,
} from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import type { ComponentType } from "react";
import type { Findable } from "@/features/command-palette/lib/rows/page-rows";
import type { RowTarget } from "@/features/command-palette/lib/rows/search-row";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";

interface Action {
  icon: ComponentType<{ className?: string }>;
  id: string;
  keywords?: readonly string[];
  snippet?: string;
  target: RowTarget;
  title: string;
  verb?: string;
}

export const actionItem = ({
  icon,
  id,
  keywords = [],
  snippet,
  target,
  title,
  verb = "Open",
}: Action): Findable => ({
  keywords,
  row: {
    id: `action-${id}`,
    mark: { icon, kind: "glyph" },
    snippet,
    target,
    title,
    verb,
  },
});

/** What you start from anywhere in a workspace, most used first. */
export const workspaceActions = (org: MemberOrganization): Findable[] => {
  const base = `/dashboard/${org.slug}`;
  const isAdmin = isWorkspaceAdmin(org.role);
  return [
    actionItem({
      icon: Plus,
      id: "new-request",
      keywords: ["add", "create", "feedback", "idea", "post"],
      target: { href: `${base}?new=1`, kind: "link" },
      title: "New request",
      verb: "Write it",
    }),
    ...(isAdmin
      ? [
          actionItem({
            icon: NotePencil,
            id: "new-release",
            keywords: ["add", "create", "changelog", "write", "draft"],
            target: { href: `${base}/changelog/new`, kind: "link" },
            title: "New release",
            verb: "Write it",
          }),
          actionItem({
            icon: UserPlus,
            id: "invite",
            keywords: ["member", "team", "add"],
            target: { href: `${base}/project/members`, kind: "link" },
            title: "Invite a teammate",
            verb: "Invite",
          }),
        ]
      : []),
    ...(org.isPublic
      ? [
          actionItem({
            icon: Globe,
            id: "public-page",
            keywords: ["portal", "website", "visit", "view"],
            target: { href: `/${org.slug}`, isNewTab: true, kind: "link" },
            title: "Open public page",
          }),
        ]
      : []),
  ];
};

export const docsAction: Findable = actionItem({
  icon: BookOpen,
  id: "docs",
  keywords: ["documentation", "help", "guide"],
  target: { href: "/docs", isNewTab: true, kind: "link" },
  title: "Read the docs",
});

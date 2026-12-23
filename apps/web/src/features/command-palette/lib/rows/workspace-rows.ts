import { ArrowsLeftRight } from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { actionItem } from "@/features/command-palette/lib/rows/action-rows";
import type { Findable } from "@/features/command-palette/lib/rows/page-rows";

/** The other workspaces somebody belongs to, found by name or address. */
export const workspaceItems = (
  workspaces: readonly Pick<MemberOrganization, "name" | "slug">[]
): Findable[] =>
  workspaces.map(({ name, slug }) =>
    actionItem({
      icon: ArrowsLeftRight,
      id: `workspace-${slug}`,
      keywords: ["switch", "workspace", slug],
      snippet: `Another workspace · ${slug}`,
      target: { href: `/dashboard/${slug}`, kind: "link" },
      title: name,
      verb: "Switch workspace",
    })
  );

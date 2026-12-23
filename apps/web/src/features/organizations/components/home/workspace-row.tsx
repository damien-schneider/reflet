import { Text } from "@ctrl-ui/react/ui/typography";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { RowCell, RowTitle } from "@/components/list/rows/row-card";
import { SignalDot } from "@/features/dashboard/components/signal/signal-dot";
import { workspaceWaiting } from "@/features/dashboard/lib/navigation/waiting";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";
import { countOf } from "@/lib/count-words";

export type Workspace = FunctionReturnType<
  typeof api.organizations.queries.list
>[number];

const ROLE_LABELS = {
  admin: "Admin",
  member: "Member",
  owner: "Owner",
} as const;

const describe = ({ isPublic, memberCount, plan }: Workspace): string =>
  [
    countOf(memberCount, "member"),
    plan === "pro" ? "Pro" : "Free",
    isPublic ? "Public page" : "Private",
  ].join(", ");

interface WorkspaceRowProps {
  /** Another workspace has the same name: its address tells them apart. */
  isNameShared: boolean;
  workspace: Workspace;
}

export function WorkspaceRow({ isNameShared, workspace }: WorkspaceRowProps) {
  const { name, role, slug, waiting } = workspace;
  const waits = workspaceWaiting(waiting);
  const facts = describe(workspace);

  return (
    <li className="hover:bg-hover relative flex items-center gap-3 px-4 py-3 transition-colors duration-150 has-focus-visible:z-1 motion-reduce:transition-none">
      <OrgAvatar org={workspace} size="md" />
      <RowCell className="flex-1">
        <Link
          aria-label={isNameShared ? `${name}, ${slug}` : name}
          className="min-w-0 rounded-md outline-offset-4 after:absolute after:inset-0"
          href={`/dashboard/${slug}`}
        >
          <RowTitle
            sub={isNameShared ? `${slug}, ${facts}` : facts}
            title={name}
          />
        </Link>
      </RowCell>
      {waits ? (
        <Text
          as="span"
          className="flex shrink-0 items-center gap-1.5"
          size="label"
          tone="muted"
        >
          <SignalDot tone="waiting" />
          {waits}
        </Text>
      ) : null}
      <Text
        as="span"
        className="w-16 shrink-0 text-end max-sm:hidden"
        size="label"
        tone="muted"
      >
        {ROLE_LABELS[role]}
      </Text>
    </li>
  );
}

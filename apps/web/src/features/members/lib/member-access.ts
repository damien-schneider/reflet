import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type Member = FunctionReturnType<
  typeof api.organizations.members.list
>[number];

export type Viewer = Pick<Member, "_id" | "role">;

export type Role = Member["role"];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  member: "Member",
  owner: "Owner",
};

/** The two roles somebody can be given. There is one owner. */
export const ROLE_OPTIONS = [
  { label: "Member", value: "member" },
  { label: "Admin", value: "admin" },
] as const;

export type GivenRole = (typeof ROLE_OPTIONS)[number]["value"];

interface MemberAccess {
  canChangeRole: boolean;
  canRemove: boolean;
  isSelf: boolean;
}

/** What the reader may do to one member. The backend holds the same rules. */
export const memberAccess = (
  member: Viewer,
  viewer: Viewer | null | undefined
): MemberAccess => {
  const isSelf = viewer?._id === member._id;
  const isOwnerRow = member.role === "owner";
  const isOwner = viewer?.role === "owner";
  const adminRemovesMember =
    viewer?.role === "admin" && member.role === "member";
  return {
    canChangeRole: isOwner && !isOwnerRow,
    canRemove: !isOwnerRow && (isSelf || isOwner || adminRemovesMember),
    isSelf,
  };
};

const ROLE_ORDER: Record<Role, number> = { admin: 1, member: 2, owner: 0 };

/** The owner first, then admins, then everybody else in the order they came. */
export const byRole = (members: readonly Member[]): Member[] =>
  members.toSorted(
    (a, b) =>
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.createdAt - b.createdAt
  );

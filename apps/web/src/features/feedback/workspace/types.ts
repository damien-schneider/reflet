import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";

export type RequestId = Id<"feedback">;

export type RequestRow = FunctionReturnType<
  typeof api.feedback.list.listByOrganization
>[number];

export type RequestDetail = NonNullable<
  FunctionReturnType<typeof api.feedback.queries.get>
>;

/** A request in a few words, in Compare and in search results. */
export type RequestCard = FunctionReturnType<
  typeof api.duplicates.compare.search
>[number];

export type RequestAuthor = RequestRow["author"];

export type RequestTag = RequestRow["tags"][number];

export type RequestOrigin = NonNullable<RequestRow["askedFrom"]>;

export type Stage = FunctionReturnType<
  typeof api.organizations.statuses.list
>[number];

export type Member = FunctionReturnType<
  typeof api.organizations.members.list
>[number];

export type WorkspaceTag = FunctionReturnType<
  typeof api.feedback.tags.list
>[number];

/** The workspace a page belongs to, and what the viewer may do there. */
export interface RequestWorkspace {
  /** Requests from outside the team wait for an admin before they go public. */
  approvesFirst: boolean;
  id: Id<"organizations">;
  isAdmin: boolean;
  isPublic: boolean;
  name: string;
  slug: string;
}

/** As much of a workspace as it takes to write a request down in it. */
export type WorkspaceRef = Pick<RequestWorkspace, "id" | "isAdmin" | "slug">;

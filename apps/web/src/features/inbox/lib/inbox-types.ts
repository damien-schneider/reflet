import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";

export type ConversationId = Id<"supportConversations">;

/** One line of the list, as the server sends it. */
export type InboxRow = FunctionReturnType<
  typeof api.support.admin.list
>[number];

/** The conversation that is open. */
export type InboxConversation = NonNullable<
  FunctionReturnType<typeof api.support.conversations.get>
>;

export type InboxMessage = FunctionReturnType<
  typeof api.support.messages.list
>[number];

export type InboxNote = FunctionReturnType<
  typeof api.support.notes.queries.list
>[number];

export type InboxSummary = NonNullable<
  FunctionReturnType<typeof api.support.inbox.summary.get>
>;

/** An admin or owner, who may answer customers. */
export interface TeamMember {
  email: string;
  id: string;
  image?: string;
  name?: string;
}

/** Who works in this inbox, and for whom. */
export interface InboxTeam {
  members: readonly TeamMember[];
  organization: {
    _id: Id<"organizations">;
    logo?: string;
    name: string;
    slug: string;
  };
  viewerId: string | undefined;
}

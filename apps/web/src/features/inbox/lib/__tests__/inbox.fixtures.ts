import type {
  Id,
  TableNames,
} from "@reflet/backend/convex/_generated/dataModel";
import { z } from "zod";
import type {
  InboxConversation,
  InboxMessage,
  InboxNote,
  InboxRow,
} from "@/features/inbox/lib/inbox-types";

export const testId = <Table extends TableNames>(
  _table: Table,
  value: string
): Id<Table> => z.custom<Id<Table>>().parse(value);

const SENT_AT = Date.UTC(2026, 11, 22, 9, 0);

const conversationFields = (id: string) => ({
  _creationTime: SENT_AT,
  _id: testId("supportConversations", id),
  createdAt: SENT_AT,
  lastMessageAt: SENT_AT,
  organizationId: testId("organizations", "org"),
  status: "open" as const,
  updatedAt: SENT_AT,
  userId: "guest",
  userUnreadCount: 0,
});

export const inboxRow = (
  id: string,
  fields: Partial<InboxRow> = {}
): InboxRow => ({
  ...conversationFields(id),
  adminUnreadCount: 0,
  ...fields,
});

export const inboxConversation = (
  id: string,
  fields: Partial<InboxConversation> = {}
): InboxConversation => ({
  ...conversationFields(id),
  isAdmin: true,
  ...fields,
});

export const inboxMessage = (
  id: string,
  fields: Partial<InboxMessage> = {}
): InboxMessage => ({
  _creationTime: SENT_AT,
  _id: testId("supportMessages", id),
  attachments: [],
  body: "Hello",
  conversationId: testId("supportConversations", "c"),
  createdAt: SENT_AT,
  isOwnMessage: false,
  isRead: false,
  senderId: "guest",
  senderType: "user",
  ...fields,
});

export const inboxNote = (
  id: string,
  fields: Partial<InboxNote> = {}
): InboxNote => ({
  _id: testId("supportNotes", id),
  author: { image: undefined, name: "Ada Okafor" },
  body: "They pay by card",
  createdAt: SENT_AT,
  isOwn: false,
  ...fields,
});

import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { DemoContext } from "./people";
import { DAY, HOUR } from "./people";

interface DemoConversation {
  email?: string;
  guest: string;
  messages: { from: "admin" | "user"; hoursAgo: number; text: string }[];
  pageUrl?: string;
  status: Doc<"supportConversations">["status"];
  subject?: string;
}

const CONVERSATIONS: DemoConversation[] = [
  {
    email: "sofia@northwind.example",
    guest: "sofia",
    messages: [
      {
        from: "user",
        hoursAgo: 3,
        text: "Hi, our October invoice still shows the old seat count. Can you check it?",
      },
      {
        from: "admin",
        hoursAgo: 2,
        text: "Thanks, Sofia. I can see the change on the 14th. I’m correcting the invoice now.",
      },
      {
        from: "user",
        hoursAgo: 1,
        text: "Perfect. Will the new PDF replace the old one, or do I need to download it again?",
      },
    ],
    pageUrl: "https://app.acme.example/billing/invoices",
    status: "open",
    subject: "October invoice",
  },
  {
    guest: "visitor-4b1",
    messages: [
      {
        from: "user",
        hoursAgo: 5,
        text: "Do you have a plan for schools?",
      },
    ],
    pageUrl: "https://acme.example/pricing",
    status: "open",
  },
  {
    email: "tomas@lumen.example",
    guest: "tomas",
    messages: [
      {
        from: "user",
        hoursAgo: 30,
        text: "The wall display signs out every night. Is there a way to keep it signed in?",
      },
      {
        from: "admin",
        hoursAgo: 27,
        text: "Yes. Create a display link in Settings, it stays signed in and can only read.",
      },
    ],
    pageUrl: "https://app.acme.example/dashboard",
    status: "awaiting_reply",
    subject: "Wall display signs out",
  },
  {
    email: "ada@halcyon.example",
    guest: "ada",
    messages: [
      {
        from: "user",
        hoursAgo: 80,
        text: "Can two people answer the same ticket?",
      },
      {
        from: "admin",
        hoursAgo: 78,
        text: "They can. Each reply shows who wrote it.",
      },
      { from: "user", hoursAgo: 77, text: "Great, that’s all I needed." },
    ],
    status: "resolved",
    subject: "Answering together",
  },
];

const insertConversation = async (
  ctx: MutationCtx,
  demo: DemoContext,
  conversation: DemoConversation
) => {
  const first = conversation.messages[0];
  const [last] = conversation.messages.slice(-1);
  if (!(first && last)) {
    return;
  }
  const unread = last.from === "user" && conversation.status === "open" ? 1 : 0;
  const conversationId = await ctx.db.insert("supportConversations", {
    adminUnreadCount: unread,
    createdAt: demo.now - first.hoursAgo * HOUR,
    guestEmail: conversation.email,
    guestId: `demo-${conversation.guest}`,
    lastMessageAt: demo.now - last.hoursAgo * HOUR,
    lastMessagePreview: last.text,
    organizationId: demo.organizationId,
    status: conversation.status,
    subject: conversation.subject,
    updatedAt: demo.now - last.hoursAgo * HOUR,
    userId: `guest:demo-${conversation.guest}`,
    userUnreadCount: 0,
  });
  for (const message of conversation.messages) {
    await ctx.db.insert("supportMessages", {
      body: message.text,
      conversationId,
      createdAt: demo.now - message.hoursAgo * HOUR,
      isRead: message !== last || unread === 0,
      senderId:
        message.from === "admin"
          ? demo.ownerId
          : `guest:demo-${conversation.guest}`,
      senderType: message.from,
    });
  }
  return conversationId;
};

export const seedSupport = async (ctx: MutationCtx, demo: DemoContext) => {
  const widgetId = await ctx.db.insert("widgets", {
    createdAt: demo.now - 200 * DAY,
    isActive: true,
    name: "Support",
    organizationId: demo.organizationId,
    updatedAt: demo.now,
    widgetId: `demo-${demo.organizationId}`,
  });
  await ctx.db.insert("widgetSettings", {
    autoOpen: false,
    position: "bottom-right",
    primaryColor: "#3c3c30",
    showLauncher: true,
    welcomeMessage: "Hi! How can we help?",
    widgetId,
    zIndex: 9999,
  });
  for (const conversation of CONVERSATIONS) {
    const conversationId = await insertConversation(ctx, demo, conversation);
    if (conversationId && conversation.pageUrl) {
      await ctx.db.insert("widgetConversations", {
        conversationId,
        createdAt: demo.now - DAY,
        lastSeenAt: demo.now - HOUR,
        metadata: {
          url: conversation.pageUrl,
          userAgent:
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
        },
        visitorId: `demo-${conversation.guest}`,
        widgetId,
      });
    }
  }
};

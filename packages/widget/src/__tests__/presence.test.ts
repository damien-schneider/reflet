import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chatMessage, mountChat, settle } from "./chat-harness";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const started = { "widget/public:getConversation": () => ({}) };

describe("the launcher", () => {
  it("shows nothing when the chat is off", async () => {
    await mountChat({}, null);
    expect(document.body.childElementCount).toBe(0);
  });

  it("counts the replies that wait, also for a screen reader", async () => {
    const chat = await mountChat({
      ...started,
      "widget/public:getUnreadCount": () => 2,
    });
    expect(chat.text(".count")).toBe("2");
    expect(chat.get(".launcher").getAttribute("aria-label")).toBe(
      "Open chat, 2 unread messages"
    );
  });

  it("gives the keyboard back when the chat closes", async () => {
    const chat = await mountChat();
    chat.get(".launcher").click();
    await settle();
    expect(chat.root()?.activeElement).toBe(chat.get("#message"));
    chat.press("#message", "Escape");
    expect(chat.find(".panel")).toBeNull();
    expect(chat.root()?.activeElement).toBe(chat.get(".launcher"));
  });

  it("opens by itself without taking the keyboard", async () => {
    const chat = await mountChat({}, { autoOpen: true });
    expect(chat.find(".panel")).not.toBeNull();
    expect(chat.root()?.activeElement).toBeNull();
  });
});

describe("replies", () => {
  it("announces a reply that arrives while the chat is open", async () => {
    const messages = [chatMessage("1", "Hello")];
    const chat = await mountChat({
      ...started,
      "widget/public:listMessages": () => messages,
    });
    chat.widget.open();
    await settle();
    expect(chat.text("p[role=status]")).toBe("");
    messages.push(chatMessage("2", "It is fixed"));
    await vi.advanceTimersByTimeAsync(5000);
    expect(chat.text("p[role=status]")).toBe("Maya: It is fixed");
  });

  it("stops asking while nobody can see the page", async () => {
    const chat = await mountChat(started);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    const before = chat.callsTo("public:getUnreadCount").length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(chat.callsTo("public:getUnreadCount")).toHaveLength(before);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(chat.callsTo("public:getUnreadCount")).toHaveLength(before + 1);
  });

  it("marks replies as read once", async () => {
    const chat = await mountChat({
      ...started,
      "widget/public:listMessages": () => [chatMessage("1", "Hello")],
    });
    chat.widget.open();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(chat.callsTo("public:markMessagesAsRead")).toHaveLength(1);
  });
});

describe("the email", () => {
  const write = async (
    answers: Parameters<typeof mountChat>[0]
  ): Promise<Awaited<ReturnType<typeof mountChat>>> => {
    const chat = await mountChat(answers);
    chat.widget.open();
    expect(chat.find("#email")).toBeNull();
    chat.type("#message", "Hello");
    chat.press("#message", "Enter");
    await settle();
    return chat;
  };

  const save = async (chat: Awaited<ReturnType<typeof mountChat>>) => {
    chat.type("#email", "sofia@example.com");
    chat.get(".email .button").click();
    await settle();
  };

  it("is asked for after the first message, with the reason", async () => {
    const chat = await write({});
    expect(chat.text("#email-why")).toBe(
      "If you leave this page, we’ll send the reply there."
    );
  });

  it("does not promise replies before the address is confirmed", async () => {
    const chat = await write({
      "widget/public:setEmail": () => ({ confirmationRequired: true }),
    });
    await save(chat);
    expect(chat.text(".email")).toContain("Confirm it there");
    chat.get("[data-action=change-email]").click();
    expect(chat.find("#email")).not.toBeNull();
  });

  it("keeps an address that was typed but not saved", async () => {
    const chat = await write({
      "widget/public:setEmail": () => ({ confirmationRequired: false }),
    });
    chat.type("#email", "sofia@example.com");
    chat.widget.close();
    chat.widget.open();
    await settle();

    const field = chat.get("#email");
    expect(field).toHaveProperty("value", "sofia@example.com");
    chat.get(".email .button").click();
    await settle();
    expect(chat.callsTo("public:setEmail")[0]?.args).toMatchObject({
      email: "sofia@example.com",
    });
  });

  it("says so when the address was not saved", async () => {
    const chat = await write({
      "widget/public:setEmail": () => {
        throw new Error("no");
      },
    });
    await save(chat);
    expect(chat.get("#email").getAttribute("aria-invalid")).toBe("true");
    expect(chat.text("#email-error")).toContain("wasn’t saved");
  });
});

describe("the team", () => {
  it("tells who answers and how fast, and nothing it does not know", async () => {
    const chat = await mountChat({
      "widget/team:get": () => ({
        medianFirstReplyMs: 5_400_000,
        members: [{ name: "Maya Chen" }, { name: "Theo Martin" }],
      }),
    });
    chat.widget.open();
    await settle();
    expect(chat.get(".faces").getAttribute("aria-label")).toBe(
      "Maya Chen, Theo Martin"
    );
    expect(chat.text(".team")).toContain("Usually replies within 2 hours");
  });
});

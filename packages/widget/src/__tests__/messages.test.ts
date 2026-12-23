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

/** jsdom has no layout, so a field is as tall as its lines here. */
const measureLines = () =>
  vi
    .spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get")
    .mockImplementation(function measure(this: HTMLTextAreaElement) {
      return this.value.split("\n").length * 22 + 18;
    });

describe("the thread", () => {
  it("shows somebody who never wrote an empty chat, not a spinner", async () => {
    const chat = await mountChat();
    chat.widget.open();
    await settle();
    expect(chat.text(".greeting")).toContain("Hi there");
    expect(chat.find(".bone")).toBeNull();
    expect(chat.callsTo("public:listMessages")).toHaveLength(0);
  });

  it("names who wrote, once for messages in a row", async () => {
    const chat = await mountChat({
      ...started,
      "widget/public:listMessages": () => [
        chatMessage("1", "Hello"),
        chatMessage("2", "How can I help?"),
        chatMessage("3", "Me too", { senderName: "Theo" }),
      ],
    });
    chat.widget.open();
    await settle();
    const names = [...(chat.root()?.querySelectorAll(".who strong") ?? [])];
    expect(names.map(({ textContent }) => textContent)).toEqual([
      "Maya",
      "Theo",
    ]);
  });

  it("never lets a message write markup", async () => {
    const chat = await mountChat({
      ...started,
      "widget/public:listMessages": () => [
        chatMessage(
          "1",
          '<img src=x onerror="alert(1)"> https://reflet.test/a'
        ),
      ],
    });
    chat.widget.open();
    await settle();
    expect(chat.find(".bubble img")).toBeNull();
    expect(chat.get(".bubble a").getAttribute("href")).toBe(
      "https://reflet.test/a"
    );
  });

  it("shows pictures, links files and says when one is gone", async () => {
    const chat = await mountChat({
      ...started,
      "widget/public:listMessages": () => [
        chatMessage("1", "", {
          attachments: [
            { contentType: "image/png", filename: "a.png", url: "https://x/a" },
            {
              contentType: "application/pdf",
              filename: "b.pdf",
              url: "https://x/b",
            },
            { contentType: "image/png", filename: "c.png", url: null },
          ],
        }),
      ],
    });
    chat.widget.open();
    await settle();
    expect(chat.get(".picture").getAttribute("alt")).toBe("a.png");
    expect(chat.get('a[href="https://x/b"]').textContent).toContain("b.pdf");
    expect(chat.text(".said > .note")).toBe("c.png couldn’t be shown.");
  });

  it("offers another try when the messages do not load", async () => {
    let isDown = true;
    const chat = await mountChat({
      ...started,
      "widget/public:listMessages": () => {
        if (isDown) {
          throw new Error("down");
        }
        return [chatMessage("1", "Back again")];
      },
    });
    chat.widget.open();
    await settle();
    expect(chat.text("[role=alert]")).toContain("The messages didn’t load.");
    isDown = false;
    chat.get("[data-action=retry]").click();
    await settle();
    expect(chat.text(".bubble")).toBe("Back again");
  });
});

describe("sending", () => {
  it("keeps the field somebody is typing in when the team arrives", async () => {
    const chat = await mountChat({
      "widget/team:get": () => ({
        hoursText: "Weekdays, 9 to 5",
        medianFirstReplyMs: null,
        members: [{ avatar: null, name: "Maya" }],
      }),
    });
    chat.widget.open();
    const field = chat.get("#message");
    field.focus();
    chat.type("#message", "My export");
    expect(chat.find(".team")).toBeNull();

    await settle();

    expect(chat.text(".team .note")).toBe("Weekdays, 9 to 5");
    expect(chat.get("#message")).toBe(field);
    expect(chat.root()?.activeElement).toBe(field);
  });

  it("sends with Enter, keeps Shift and Enter for a new line", async () => {
    const chat = await mountChat();
    chat.widget.open();
    chat.type("#message", "Hello");
    chat.press("#message", "Enter", { shiftKey: true });
    await settle();
    expect(chat.callsTo("public:sendMessage")).toHaveLength(0);
    chat.press("#message", "Enter");
    expect(chat.text(".own .note")).toBe("Sending");
    await settle();
    expect(chat.callsTo("public:sendMessage")[0]?.args).toMatchObject({
      body: "Hello",
      metadata: {
        language: navigator.language,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        url: `${window.location.origin}/`,
      },
    });
  });

  it("keeps the field as tall as its text, whatever else changes", async () => {
    measureLines();
    const chat = await mountChat(started);
    chat.widget.open();
    chat.type("#message", "One\nTwo\nThree");
    expect(chat.get("#message").style.height).toBe("84px");

    // The messages arrive, and draw the panel again.
    await settle();
    expect(chat.get("#message").style.height).toBe("84px");

    chat.widget.close();
    chat.widget.open();
    expect(chat.get("#message").style.height).toBe("84px");

    chat.press("#message", "Enter");
    expect(chat.get("#message").style.height).toBe("40px");
  });

  it("keeps the newest message in sight once the field has grown", async () => {
    measureLines();
    const chat = await mountChat(started);
    chat.widget.open();
    await settle();
    const heights: string[] = [];
    vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(() => {
      heights.push(chat.get("#message").style.height);
    });

    chat.type("#message", "One\nTwo");
    expect(heights).toEqual(["62px"]);
  });

  it("keeps a message that failed in the thread, ready to send again", async () => {
    let isDown = true;
    const chat = await mountChat({
      "widget/public:sendMessage": () => {
        if (isDown) {
          throw new Error("down");
        }
        return { conversationId: "c1", messageId: "m1" };
      },
    });
    chat.widget.open();
    chat.type("#message", "Do not lose me");
    chat.press("#message", "Enter");
    await settle();
    expect(chat.text(".own [role=alert]")).toBe("Not sent. Try again");
    isDown = false;
    chat.get("[data-action=resend]").click();
    await settle();
    expect(chat.callsTo("public:sendMessage")).toHaveLength(2);
    expect(chat.find("[role=alert]")).toBeNull();
  });

  it("refuses a file it can’t send and says what works", async () => {
    const chat = await mountChat();
    chat.widget.open();
    const paste = new Event("paste", { bubbles: true });
    Object.defineProperty(paste, "clipboardData", {
      value: {
        files: [
          new File(["x"], "plan.pdf", { type: "application/pdf" }),
          new File(["x"], "notes.txt", { type: "text/plain" }),
        ],
      },
    });
    chat.get("#message").dispatchEvent(paste);
    expect(chat.text(".files .cut")).toBe("plan.pdf");
    expect(chat.text(".write [role=alert]")).toBe(
      "notes.txt isn’t a picture or a PDF. Use PDF, GIF, JPEG, PNG or WebP."
    );
    chat.get('[aria-label="Remove plan.pdf"]').click();
    expect(chat.find(".files")).toBeNull();
  });
});

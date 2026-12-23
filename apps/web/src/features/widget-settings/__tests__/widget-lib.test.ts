import { describe, expect, it } from "vitest";
import type {
  ChatConfig,
  WidgetDraft,
} from "@/features/widget-settings/lib/widget-draft";
import type { ChatValues } from "@/features/widget-settings/lib/widget-values";
import {
  conversationsSentence,
  hasInvalidChat,
  toChatConfig,
  toWidgetConfig,
  toWidgetValues,
} from "@/features/widget-settings/lib/widget-values";
import { createPreviewServer } from "@/features/widget-settings/preview/preview-server";

const CONFIG = {
  allowScreenshots: true,
  enabled: true,
  label: null,
  launcher: "icon_text",
  position: "bottom-right",
  showReleaseNotes: true,
  showRoadmap: false,
  whoCanPost: "everyone",
} as const;

const CHAT: ChatValues = {
  autoOpen: false,
  greetingMessage: "  ",
  isActive: true,
  position: "bottom-right",
  primaryColor: "#59724b",
  showLauncher: true,
  welcomeMessage: "Hello",
  zIndex: 9999,
};

describe("what is saved", () => {
  it("sends an emptied label as no label, so the default comes back", () => {
    const values = toWidgetValues(CONFIG, []);
    expect(values.label).toBe("");
    expect(toWidgetConfig({ ...values, label: "  " }).label).toBeNull();
    expect(toWidgetConfig({ ...values, label: " Ideas " }).label).toBe("Ideas");
  });

  it("holds back a chat that greets nobody or has a wrong color", () => {
    const isHeldBack = (edits: Partial<ChatValues>) =>
      hasInvalidChat({
        ...toWidgetValues(CONFIG, []),
        chats: { a: { ...CHAT, ...edits } },
      });
    expect(isHeldBack({})).toBe(false);
    expect(isHeldBack({ welcomeMessage: " " })).toBe(true);
    expect(isHeldBack({ primaryColor: "#3c3c3" })).toBe(true);
  });
});

describe("the server behind the preview", () => {
  const chat: ChatConfig = toChatConfig(CHAT, {
    hideBranding: false,
    organizationLogo: undefined,
    organizationName: "Acme",
    widgetId: "widget",
  });
  const feedback: WidgetDraft = {
    answers: { "/api/v1/feedback/list": '[{"title":"Dark mode"}]' },
    config: CONFIG,
    install: "script",
    kind: "feedback",
    primaryColor: "#59724b",
    workspace: { name: "Acme", slug: "acme" },
  };
  const get = (url: string) => ({ body: "", method: "GET", url });

  it("answers a widget with the settings that are not saved yet", async () => {
    const answer = createPreviewServer();
    const config = answer(feedback, get("https://x.test/api/v1/widget/config"));
    expect(await config?.json()).toMatchObject({
      widget: { label: null },
      workspace: { name: "Acme" },
    });
    const list = answer(feedback, get("/api/v1/feedback/list?limit=20"));
    expect(await list?.json()).toEqual([{ title: "Dark mode" }]);
  });

  it("takes a post without sending it anywhere", async () => {
    const answer = createPreviewServer();
    const posted = answer(feedback, {
      body: "{}",
      method: "POST",
      url: "/api/v1/feedback/create",
    });
    expect(await posted?.json()).toMatchObject({ isApproved: true });
  });

  it("keeps a chat going, and leaves other requests alone", async () => {
    const answer = createPreviewServer();
    const draft: WidgetDraft = { chat, kind: "chat" };
    const call = (path: string, args: object) =>
      answer(draft, {
        body: JSON.stringify({ args, path: `widget/public:${path}` }),
        method: "POST",
        url: "https://x.test/api/mutation",
      });
    call("sendMessage", { body: "Anybody there?" });
    expect(await call("listMessages", {})?.json()).toMatchObject({
      value: [{ body: "Anybody there?", isOwnMessage: true }],
    });
    expect(answer(draft, get("https://x.test/logo.png"))).toBeNull();
  });

  it("leaves an empty greeting out of the chat", () => {
    expect(chat.greetingMessage).toBeUndefined();
  });
});

describe("how many conversations a chat had", () => {
  const sentence = (conversationCount: number, hasMoreConversations = false) =>
    conversationsSentence({ conversationCount, hasMoreConversations });

  it("says so when it stopped counting", () => {
    expect(sentence(1)).toBe("1 conversation so far");
    expect(sentence(1000)).toBe("1,000 conversations so far");
    expect(sentence(1000, true)).toBe("1,000+ conversations so far");
  });
});

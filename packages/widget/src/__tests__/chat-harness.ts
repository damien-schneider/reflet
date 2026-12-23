import { onTestFinished, vi } from "vitest";
import type { ChatConfig, Message } from "../api/types";
import { RefletWidget } from "../widget";

type Answer = (args: Record<string, unknown>) => unknown;

interface Call {
  args: Record<string, unknown>;
  path: string;
}

export const chatConfig: ChatConfig = {
  autoOpen: false,
  greetingMessage: "Ask us anything.",
  hideBranding: false,
  organizationName: "Acme",
  position: "bottom-right",
  primaryColor: "#3c3c30",
  showLauncher: true,
  welcomeMessage: "Hi there",
  zIndex: 9999,
};

export const chatMessage = (
  id: string,
  body: string,
  extra: Partial<Message> = {}
): Message => ({
  attachments: [],
  body,
  createdAt: Date.now(),
  id,
  isOwnMessage: false,
  senderName: "Maya",
  ...extra,
});

/** Ends every request and every drawing that is already on its way. */
export const settle = () => vi.advanceTimersByTimeAsync(0);

const readCall = (init: RequestInit | undefined): Call =>
  JSON.parse(typeof init?.body === "string" ? init.body : "{}");

const attachShadow = Element.prototype.attachShadow;

/** The chat on a page, with a server that answers what a test tells it to. */
export const mountChat = async (
  answers: Record<string, Answer> = {},
  config: Partial<ChatConfig> | null = {}
) => {
  let root: ShadowRoot | undefined;
  vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function open(
    this: Element,
    init
  ) {
    root = attachShadow.call(this, init);
    return root;
  });
  const calls: Call[] = [];
  const server: Record<string, Answer> = {
    "widget/public:getConfig": () => config && { ...chatConfig, ...config },
    "widget/public:getUnreadCount": () => 0,
    "widget/public:listMessages": () => [],
    "widget/public:markMessagesAsRead": () => true,
    "widget/public:sendMessage": () => ({
      conversationId: "c1",
      messageId: "m1",
    }),
    ...answers,
  };
  vi.stubGlobal("fetch", (_url: string, init?: RequestInit) => {
    const call = readCall(init);
    calls.push(call);
    try {
      const value = server[call.path]?.(call.args) ?? null;
      return Promise.resolve(Response.json({ status: "success", value }));
    } catch {
      return Promise.resolve(
        Response.json({ errorMessage: "Server Error", status: "error" })
      );
    }
  });
  const widget = new RefletWidget("w1");
  onTestFinished(() => widget.destroy());
  await widget.init();
  const find = (selector: string) =>
    root?.querySelector<HTMLElement>(selector) ?? null;
  const get = (selector: string): HTMLElement => {
    const element = find(selector);
    if (!element) {
      throw new Error(`Nothing matches ${selector}`);
    }
    return element;
  };
  const type = (selector: string, text: string): void => {
    const field = get(selector);
    if (
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLInputElement
    ) {
      field.value = text;
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };
  const press = (selector: string, key: string, init: KeyboardEventInit = {}) =>
    get(selector).dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        key,
        ...init,
      })
    );
  return {
    callsTo: (path: string) =>
      calls.filter((call) => call.path === `widget/${path}`),
    find,
    get,
    press,
    root: () => root,
    server,
    text: (selector: string) => find(selector)?.textContent?.trim() ?? "",
    type,
    widget,
  };
};

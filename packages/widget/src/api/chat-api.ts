import type { Guard } from "@reflet/widget-core/api/client";
import { isRecord, parseResponse } from "@reflet/widget-core/api/client";
import { pageUrl } from "@reflet/widget-core/dom/page";
import {
  isAnything,
  isConfig,
  isConversation,
  isCount,
  isEmailAnswer,
  isMessageList,
  isStoredFile,
  isTeam,
  isText,
} from "./guards";
import type { ChatConfig, Message, Team, Upload } from "./types";
import { readVisitorId } from "./visitor-id";

declare const __CONVEX_URL__: string;

type Call = <T>(name: string, isValid: Guard<T>, args?: object) => Promise<T>;

const callConvex = async (
  kind: "mutation" | "query",
  path: string,
  args: object
): Promise<unknown> => {
  const response = await fetch(`${__CONVEX_URL__}/api/${kind}`, {
    body: JSON.stringify({ args, format: "json", path }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const answer: unknown = await response.json();
  if (!(isRecord(answer) && answer.status === "success")) {
    throw new Error(`Reflet refused ${path}`);
  }
  return answer.value;
};

/** What the chat asks Reflet, on behalf of one visitor of one widget. */
export class ChatApi {
  private readonly widgetId: string;
  private visitorId: string | null = null;

  constructor(widgetId: string) {
    this.widgetId = widgetId;
  }

  /** Null when the widget is off or unknown. The visitor gets no id until it is on. */
  getConfig = async (): Promise<ChatConfig | null> =>
    parseResponse(
      await callConvex("query", "widget/public:getConfig", {
        widgetId: this.widgetId,
      }),
      isConfig
    );

  getTeam = async (): Promise<Team | null> =>
    parseResponse(
      await callConvex("query", "widget/team:get", { widgetId: this.widgetId }),
      isTeam
    );

  getConversation = (): Promise<{ guestEmail?: string } | null> =>
    this.ask("public:getConversation", isConversation);

  getMessages = (): Promise<Message[]> =>
    this.ask("public:listMessages", isMessageList);

  getUnreadCount = (): Promise<number> =>
    this.ask("public:getUnreadCount", isCount);

  markRead = (): Promise<unknown> =>
    this.tell("public:markMessagesAsRead", isAnything);

  setEmail = (email: string): Promise<{ confirmationRequired: boolean }> =>
    this.tell("public:setEmail", isEmailAnswer, { email });

  sendMessage = (body: string, attachments: Upload[]): Promise<unknown> =>
    this.tell("public:sendMessage", isAnything, {
      attachments: attachments.length > 0 ? attachments : undefined,
      body,
      metadata: {
        language: navigator.language,
        referrer: document.referrer || undefined,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        url: pageUrl(),
        userAgent: navigator.userAgent,
      },
    });

  upload = async (file: File): Promise<Upload> => {
    const url = await this.tell("uploads:generateUploadUrl", isText);
    const response = await fetch(url, {
      body: file,
      headers: { "Content-Type": file.type },
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(`Could not upload ${file.name}`);
    }
    const { storageId } = parseResponse(await response.json(), isStoredFile);
    return { filename: file.name, storageId };
  };

  private readonly ask: Call = (name, isValid, args) =>
    this.call("query", { args, name }, isValid);

  private readonly tell: Call = (name, isValid, args) =>
    this.call("mutation", { args, name }, isValid);

  private async call<T>(
    kind: "mutation" | "query",
    { args, name }: { args?: object; name: string },
    isValid: Guard<T>
  ): Promise<T> {
    this.visitorId ??= readVisitorId();
    return parseResponse(
      await callConvex(kind, `widget/${name}`, {
        visitorId: this.visitorId,
        widgetId: this.widgetId,
        ...args,
      }),
      isValid
    );
  }
}

import type { WidgetDraft } from "@/features/widget-settings/lib/widget-draft";

const API_PREFIX = "/api/v1/";
const CHAT_PATHS = new Set(["/api/query", "/api/mutation"]);
const CHAT_MODULE = "widget/public:";

const readAnswer = (draft: WidgetDraft, path: string): string | undefined =>
  draft.kind === "chat" ? undefined : draft.answers[path];

const answerConfig = (draft: WidgetDraft): Response =>
  Response.json(
    draft.kind === "feedback"
      ? {
          primaryColor: draft.primaryColor,
          widget: draft.config,
          workspace: draft.workspace,
        }
      : {}
  );

/** A write looks like it worked, and nothing is saved. */
const answerWrite = (path: string): Response => {
  if (path.endsWith("/create")) {
    return Response.json({ feedbackId: "preview", isApproved: true });
  }
  if (path.endsWith("/upload-url")) {
    return Response.json({ uploadUrl: `${API_PREFIX}preview-upload` });
  }
  return Response.json({ storageId: "preview", success: true });
};

const answerApi = (
  draft: WidgetDraft,
  path: string,
  method: string
): Response => {
  if (method !== "GET") {
    return answerWrite(path);
  }
  if (path === `${API_PREFIX}widget/config`) {
    return answerConfig(draft);
  }
  const answer = readAnswer(draft, path);
  return answer ? Response.json(JSON.parse(answer)) : Response.json([]);
};

interface ChatCall {
  args: Record<string, unknown>;
  name: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readChatCall = (body: string): ChatCall | null => {
  const call: unknown = JSON.parse(body || "null");
  if (!(isRecord(call) && typeof call.path === "string")) {
    return null;
  }
  const name = call.path.startsWith(CHAT_MODULE)
    ? call.path.slice(CHAT_MODULE.length)
    : null;
  return name ? { args: isRecord(call.args) ? call.args : {}, name } : null;
};

/** Keeps what is typed in the preview for as long as the frame is open. */
const createChat = () => {
  const messages: Record<string, unknown>[] = [];
  const send = (text: unknown) => {
    const id = `preview-${messages.length}`;
    messages.push({
      attachments: [],
      body: text,
      createdAt: Date.now(),
      id,
      isOwnMessage: true,
      senderType: "user",
    });
    return { conversationId: "preview", messageId: id };
  };

  return (draft: WidgetDraft, { args, name }: ChatCall): unknown => {
    switch (name) {
      case "getConfig":
        return draft.kind === "chat" ? draft.chat : null;
      case "getUnreadCount":
        return 0;
      case "listMessages":
        return [...messages];
      case "markMessagesAsRead":
        return true;
      case "sendMessage":
        return send(args.body);
      case "setEmail":
        return { confirmationRequired: false };
      default:
        return null;
    }
  };
};

export interface WidgetRequest {
  body: string;
  method: string;
  url: string;
}

/** Answers a widget from the draft. Null means the request is not a widget's. */
export function createPreviewServer() {
  const answerChat = createChat();

  return (draft: WidgetDraft, request: WidgetRequest): Response | null => {
    const { pathname } = new URL(request.url, "http://preview.invalid");
    if (pathname.startsWith(API_PREFIX)) {
      return answerApi(draft, pathname, request.method);
    }
    const call = CHAT_PATHS.has(pathname) ? readChatCall(request.body) : null;
    return call
      ? Response.json({ status: "success", value: answerChat(draft, call) })
      : null;
  };
}

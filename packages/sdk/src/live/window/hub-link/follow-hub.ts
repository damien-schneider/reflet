import type { LiveWindowMessage } from "../../protocol";
import { LIVE_HUB_ENDPOINTS, liveWindowMessageSchema } from "../../protocol";
import { HUB_HEADERS } from "./hub-client";

const RECONNECT_DELAY_MS = 2000;

export type StreamLink = "connecting" | "open" | "lost" | "elsewhere";

async function* readLines(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffered += decoder.decode(value, { stream: true });
    const lines = buffered.split("\n");
    buffered = lines.pop() ?? "";
    yield* lines.filter((line) => line.trim() !== "");
  }
  if (buffered.trim() !== "") {
    yield buffered;
  }
}

async function followStream(
  signal: AbortSignal,
  handlers: {
    onMessage: (message: LiveWindowMessage) => void;
    onOpen: () => void;
  }
): Promise<"ended" | "elsewhere"> {
  const response = await fetch(LIVE_HUB_ENDPOINTS.windowStream, {
    headers: HUB_HEADERS,
    signal,
  });
  if (!(response.ok && response.body)) {
    throw new Error(`The Reflet Live hub answered ${response.status}.`);
  }
  let isOpen = false;
  for await (const line of readLines(response.body)) {
    const message = liveWindowMessageSchema.parse(JSON.parse(line));
    if (message.kind === "elsewhere") {
      return "elsewhere";
    }
    if (!isOpen) {
      isOpen = true;
      handlers.onOpen();
    }
    handlers.onMessage(message);
  }
  return "ended";
}

/** Follows the hub, again after every break, until the function it returns is called. */
export function followHub({
  onLink,
  onMessage,
}: {
  onLink: (link: StreamLink) => void;
  onMessage: (message: LiveWindowMessage) => void;
}): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  let reconnect: ReturnType<typeof setTimeout> | undefined;

  const reconnectLater = () => {
    if (signal.aborted) {
      return;
    }
    onLink("lost");
    reconnect = setTimeout(connect, RECONNECT_DELAY_MS);
  };
  const connect = () => {
    followStream(signal, { onMessage, onOpen: () => onLink("open") }).then(
      (end) => {
        if (end === "elsewhere") {
          onLink("elsewhere");
        } else {
          reconnectLater();
        }
      },
      reconnectLater
    );
  };
  connect();

  return () => {
    controller.abort();
    clearTimeout(reconnect);
  };
}

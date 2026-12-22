import { z } from "zod";
import type { SpeakerToken } from "../../../protocol";
import { SPEECH_SAMPLE_RATE } from "../../audio/speech-chunker";
import { encodePcm16 } from "../../audio/wav";
import { STREAMING_DELAY_MS } from "../speaker-turns";
import { bytesToBase64 } from "./base64";

const serverMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("session.created") }),
  z.object({ type: z.literal("session.updated") }),
  z.object({
    speaker_id: z.string().nullish(),
    type: z.literal("transcription.segment"),
  }),
  z.object({ type: z.literal("transcription.done") }),
  z.object({
    error: z.object({ message: z.unknown() }),
    type: z.literal("error"),
  }),
]);
type ServerMessage = z.infer<typeof serverMessageSchema>;

const HANDLED_MESSAGE_TYPES = new Set<string>(
  serverMessageSchema.options.map((option) => option.shape.type.value)
);
const envelopeSchema = z.object({ type: z.string() });

export interface RealtimeFailure {
  kind: "closed" | "error";
  message: string;
}

export interface RealtimeConnection {
  close: () => void;
  end: () => Promise<void>;
  sendAudio: (samples: Float32Array) => void;
}

export interface RealtimeConnectionOptions {
  onFailure: (failure: RealtimeFailure) => void;
  onReady: () => void;
  onSpeaker: (speakerId: string) => void;
  references: Record<string, string>;
  token: SpeakerToken;
}

type ConnectionPhase =
  "connecting" | "configuring" | "streaming" | "ending" | "closed";

function readServerMessage(data: unknown): ServerMessage | null {
  if (typeof data !== "string") {
    throw new Error("Mistral sent a binary message.");
  }
  const message: unknown = JSON.parse(data);
  const { type } = envelopeSchema.parse(message);
  return HANDLED_MESSAGE_TYPES.has(type)
    ? serverMessageSchema.parse(message)
    : null;
}

function sessionUpdate(references: Record<string, string>) {
  const hasReferences = Object.keys(references).length > 0;
  return {
    session: {
      audio_format: { encoding: "pcm_s16le", sample_rate: SPEECH_SAMPLE_RATE },
      diarize: true,
      ...(hasReferences ? { speaker_references: references } : {}),
      target_streaming_delay_ms: STREAMING_DELAY_MS,
    },
    type: "session.update",
  };
}

class MistralConnection implements RealtimeConnection {
  private readonly closed: Promise<void>;
  private markClosed: () => void = () => undefined;
  private readonly options: RealtimeConnectionOptions;
  private phase: ConnectionPhase = "connecting";
  private readonly socket: WebSocket;

  constructor(options: RealtimeConnectionOptions) {
    this.options = options;
    this.closed = new Promise<void>((resolve) => {
      this.markClosed = resolve;
    });
    this.socket = new WebSocket(options.token.url, [
      "realtime",
      options.token.token,
    ]);
    this.socket.addEventListener("message", (event) => this.read(event.data));
    this.socket.addEventListener("error", () =>
      this.lose(
        "The speaker stream failed, or the page’s security policy blocked it."
      )
    );
    this.socket.addEventListener("close", (event) =>
      this.lose(`The speaker stream closed (${event.code}).`)
    );
  }

  close = (): void => {
    this.phase = "closed";
    this.socket.close();
    this.markClosed();
  };

  end = (): Promise<void> => {
    if (this.phase === "streaming") {
      this.phase = "ending";
      this.send({ type: "input_audio.end" });
    } else if (this.phase !== "ending") {
      this.close();
    }
    return this.closed;
  };

  sendAudio = (samples: Float32Array): void => {
    if (this.phase !== "streaming") {
      throw new Error("The speaker stream is not ready for audio.");
    }
    this.send({
      audio: bytesToBase64(encodePcm16(samples)),
      type: "input_audio.append",
    });
  };

  private fail(failure: RealtimeFailure): void {
    if (this.phase !== "closed") {
      this.close();
      this.options.onFailure(failure);
    }
  }

  private handle(message: ServerMessage): void {
    switch (message.type) {
      case "session.created":
        this.phase = "configuring";
        this.send(sessionUpdate(this.options.references));
        return;
      case "session.updated":
        this.phase = "streaming";
        this.options.onReady();
        return;
      case "transcription.segment":
        if (message.speaker_id) {
          this.options.onSpeaker(message.speaker_id);
        }
        return;
      case "transcription.done":
        this.lose("Mistral ended the speaker stream.");
        return;
      default: {
        const reason = message.error.message;
        this.fail({
          kind: "error",
          message: typeof reason === "string" ? reason : JSON.stringify(reason),
        });
      }
    }
  }

  /** The stream is over: expected once `end` was called, a failure before. */
  private lose(message: string): void {
    if (this.phase === "ending") {
      this.close();
      return;
    }
    this.fail({ kind: "closed", message });
  }

  private read(data: unknown): void {
    let message: ServerMessage | null;
    try {
      message = readServerMessage(data);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.fail({
        kind: "error",
        message: `Unreadable speaker event: ${reason}`,
      });
      return;
    }
    if (message && this.phase !== "closed") {
      this.handle(message);
    }
  }

  private send(message: object): void {
    this.socket.send(JSON.stringify(message));
  }
}

export function openRealtimeConnection(
  options: RealtimeConnectionOptions
): RealtimeConnection {
  return new MistralConnection(options);
}

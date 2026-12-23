import { useEffect, useState } from "react";
import type {
  LiveApp,
  LiveCapture,
  LiveCommand,
  LiveFocus,
  LiveHubEntry,
  LiveWindowMessage,
} from "../../protocol";
import type { StreamLink } from "./follow-hub";
import { followHub } from "./follow-hub";

export interface HubActivity {
  agentFollowing: boolean;
  apps: LiveApp[];
  entries: LiveHubEntry[];
  focus: LiveFocus | null;
  lastCapture: LiveCapture | null;
  transcribing: number;
}

type CommandListener = (action: LiveCommand) => void;

export interface CommandChannel {
  subscribe: (listener: CommandListener) => () => void;
}

export interface HubStream {
  activity: HubActivity;
  commands: CommandChannel;
  epoch: number;
  link: StreamLink;
}

const NO_ACTIVITY: HubActivity = {
  agentFollowing: false,
  apps: [],
  entries: [],
  focus: null,
  lastCapture: null,
  transcribing: 0,
};

function createCommandChannel() {
  const listeners = new Set<CommandListener>();
  return {
    emit: (action: LiveCommand) => {
      for (const listener of listeners) {
        listener(action);
      }
    },
    subscribe: (listener: CommandListener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function withMessage(
  activity: HubActivity,
  message: LiveWindowMessage
): HubActivity {
  switch (message.kind) {
    case "apps":
      return { ...activity, apps: message.apps, focus: message.focus };
    case "feed":
      return {
        ...activity,
        entries: message.entries,
        transcribing: message.transcribing,
      };
    case "capture":
      return { ...activity, lastCapture: message.capture };
    case "agent":
      return { ...activity, agentFollowing: message.following };
    default:
      return activity;
  }
}

export function useHubStream(): HubStream {
  const [commands] = useState(createCommandChannel);
  const [link, setLink] = useState<StreamLink>("connecting");
  const [epoch, setEpoch] = useState(0);
  const [activity, setActivity] = useState(NO_ACTIVITY);

  useEffect(
    () =>
      followHub({
        onLink: (next) => {
          setLink(next);
          if (next === "open") {
            setEpoch((current) => current + 1);
          }
        },
        onMessage: (message) => {
          if (message.kind === "command") {
            commands.emit(message.action);
          } else {
            setActivity((current) => withMessage(current, message));
          }
        },
      }),
    [commands]
  );

  return { activity, commands, epoch, link };
}

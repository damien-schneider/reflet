export interface ChatConfig {
  autoOpen: boolean;
  greetingMessage?: string;
  hideBranding?: boolean;
  organizationLogo?: string;
  organizationName: string;
  position: "bottom-left" | "bottom-right";
  primaryColor: string;
  showLauncher: boolean;
  welcomeMessage: string;
  zIndex: number;
}

export interface Attachment {
  contentType?: string;
  filename: string;
  /** Null when the file turned out not to be what it said. */
  url: string | null;
}

export interface Message {
  attachments: Attachment[];
  body: string;
  createdAt: number;
  id: string;
  isOwnMessage: boolean;
  /** Only on messages of the team. */
  senderAvatar?: string | null;
  senderName?: string | null;
}

export interface Team {
  hoursText?: string;
  medianFirstReplyMs?: number;
  members: { image?: string | null; name: string }[];
}

export interface Upload {
  filename: string;
  storageId: string;
}

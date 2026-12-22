import {
  hasStrings,
  isArrayOf,
  isRecord,
} from "@reflet/widget-core/api/client";
import type { Attachment, ChatConfig, Message, Team } from "./types";

export const isConfig = (data: unknown): data is ChatConfig | null =>
  data === null ||
  (hasStrings(data, ["organizationName", "primaryColor", "welcomeMessage"]) &&
    isRecord(data) &&
    typeof data.showLauncher === "boolean" &&
    typeof data.zIndex === "number");

const isAttachment = (data: unknown): data is Attachment =>
  hasStrings(data, ["filename"]) &&
  isRecord(data) &&
  (data.url === null || typeof data.url === "string");

const isMessage = (data: unknown): data is Message =>
  hasStrings(data, ["id", "body"]) &&
  isRecord(data) &&
  typeof data.createdAt === "number" &&
  typeof data.isOwnMessage === "boolean" &&
  isArrayOf(isAttachment)(data.attachments);

export const isMessageList = isArrayOf(isMessage);

export const isConversation = (
  data: unknown
): data is { guestEmail?: string } | null => data === null || isRecord(data);

export const isTeam = (data: unknown): data is Team | null =>
  data === null ||
  (isRecord(data) &&
    isArrayOf((member): member is Team["members"][number] =>
      hasStrings(member, ["name"])
    )(data.members));

export const isCount = (data: unknown): data is number =>
  typeof data === "number";

export const isText = (data: unknown): data is string =>
  typeof data === "string";

export const isEmailAnswer = (
  data: unknown
): data is { confirmationRequired: boolean } =>
  isRecord(data) && typeof data.confirmationRequired === "boolean";

export const isStoredFile = (data: unknown): data is { storageId: string } =>
  hasStrings(data, ["storageId"]);

export const isAnything = (_data: unknown): _data is unknown => true;

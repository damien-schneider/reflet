import { LONGEST_CHAT_MESSAGE } from "@reflet/widget-core/api/limits";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import {
  avatar,
  closeButton,
  message,
  retryButton,
  workspaceLogo,
} from "@reflet/widget-core/dom/parts";
import { poweredBy } from "@reflet/widget-core/icons/brand";
import {
  chatIcon,
  closeIcon,
  paperclipIcon,
} from "@reflet/widget-core/icons/icons";
import { replyTimeText } from "@reflet/widget-core/text/time";
import { FILES } from "../chat/chat";
import type { ChatState } from "../chat/state";
import { renderEmail } from "./email";
import { renderThread } from "./thread";

const MOST_COUNTED = 99;

const sideOf = (position: string): "left" | "right" =>
  position === "bottom-left" ? "left" : "right";

export const renderLauncher = ({ config, unreadCount }: ChatState): Markup => {
  const waiting =
    unreadCount > 0
      ? `, ${unreadCount} unread ${unreadCount === 1 ? "message" : "messages"}`
      : "";
  return html`<button class="launcher icon ${sideOf(config.position)}" type="button" data-action="open" aria-haspopup="dialog" aria-label="Open chat${waiting}">${chatIcon}${
    unreadCount > 0 &&
    html`<span class="count" aria-hidden="true">${unreadCount > MOST_COUNTED ? "99+" : unreadCount}</span>`
  }</button>`;
};

/** Who reads this, and what is known about when they answer. Nothing is promised that is not. */
const renderTeam = ({ team }: ChatState): Markup | null => {
  if (!team) {
    return null;
  }
  const facts = [
    team.medianFirstReplyMs && replyTimeText(team.medianFirstReplyMs),
    team.hoursText,
  ].filter(Boolean);
  if (team.members.length === 0 && facts.length === 0) {
    return null;
  }
  const names = team.members.map(({ name }) => name).join(", ");
  return html`<div class="team" data-key="team">${
    names &&
    html`<span class="faces" role="img" aria-label="${names}">${team.members.map((member) => avatar(member, 28))}</span>`
  }<span class="note">${facts.length > 0 ? facts.join(". ") : names}</span></div>`;
};

const LOADING = html`<div class="thread" role="status" aria-label="Loading messages"><div class="bone" style="width:60%;height:44px"></div><div class="bone" style="width:48%;height:44px;margin-left:auto"></div></div>`;

const renderConversation = (state: ChatState): Markup => {
  switch (state.messagesStatus) {
    case "loading":
      return LOADING;
    case "failed":
      return message({
        action: retryButton("retry"),
        role: "alert",
        title: "The messages didn’t load.",
      });
    default:
      return html`${renderThread(state)}${renderEmail(state)}`;
  }
};

const renderFiles = (files: File[]): Markup =>
  html`<ul class="files" aria-label="Files to send">${files.map(
    (file, index) =>
      html`<li class="file" data-key="${file.name}${index}"><span class="cut">${file.name}</span><button class="icon-button" type="button" data-action="detach" data-id="${index}" aria-label="Remove ${file.name}">${closeIcon}</button></li>`
  )}</ul>`;

const renderComposer = ({ draft, fileError, files }: ChatState): Markup =>
  html`<form class="write" data-form="message">${files.length > 0 && renderFiles(files)}${
    fileError && html`<p class="error" role="alert">${fileError}</p>`
  }<div class="composer"><textarea class="field" id="message" rows="1" placeholder="Message the team" aria-label="Message the team" maxlength="${LONGEST_CHAT_MESSAGE}" enterkeyhint="send">${draft}</textarea><label class="icon-button attach">${paperclipIcon}<span class="sr">Add a file</span><input class="sr" type="file" accept="${Object.keys(FILES.types).join(",")}" multiple></label><button class="button" type="submit">Send</button></div></form>`;

export const renderPanel = (state: ChatState): Markup => {
  const { hideBranding, organizationLogo, organizationName, position } =
    state.config;
  return html`<section class="panel floating ${sideOf(position)}" role="dialog" aria-labelledby="title" tabindex="-1"><header class="head">${workspaceLogo({ logo: organizationLogo, name: organizationName })}<h2 class="head-title" id="title">${organizationName} support</h2>${closeButton("Close chat")}</header>${renderTeam(state)}<div class="scroll chat-scroll">${renderConversation(state)}</div>${renderComposer(state)}${poweredBy(hideBranding ?? false)}</section>`;
};

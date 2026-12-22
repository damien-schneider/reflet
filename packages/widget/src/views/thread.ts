import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import { avatar, workspaceLogo } from "@reflet/widget-core/dom/parts";
import { fileIcon } from "@reflet/widget-core/icons/icons";
import { withLinks } from "@reflet/widget-core/text/links";
import { formatClock, formatDay } from "@reflet/widget-core/text/time";
import type { Attachment, ChatConfig, Message } from "../api/types";
import type { ChatState, Outgoing } from "../chat/state";

const SAME_RUN_MS = 10 * 60_000;

const renderFile = (name: string): Markup =>
  html`<span class="file">${fileIcon}<span class="cut">${name}</span></span>`;

const renderAttachment = ({
  contentType = "",
  filename,
  url,
}: Attachment): Markup => {
  if (url === null) {
    return html`<span class="note">${filename} couldn’t be shown.</span>`;
  }
  const inside = contentType.startsWith("image/")
    ? html`<img class="picture" src="${url}" alt="${filename}" loading="lazy">`
    : renderFile(filename);
  return html`<a href="${url}" target="_blank" rel="noopener noreferrer">${inside}</a>`;
};

const renderBody = (body: string): Markup | null =>
  body ? html`<p class="bubble">${withLinks(body)}</p>` : null;

const renderOwn = (message: Message): Markup =>
  html`<li class="own" data-key="${message.id}"><span class="sr">You, ${formatClock(message.createdAt)}</span>${renderBody(message.body)}${message.attachments.map(renderAttachment)}</li>`;

const renderTeam = (
  message: Message,
  { config, isNewRun }: { config: ChatConfig; isNewRun: boolean }
): Markup => {
  const name = message.senderName || config.organizationName;
  const face = avatar({ image: message.senderAvatar, name }, 28);
  return html`<li class="theirs ${!isNewRun && "again"}" data-key="${message.id}">${isNewRun && face}<div class="said">${
    isNewRun &&
    html`<p class="who"><strong>${name}</strong><span class="note">${formatClock(message.createdAt)}</span></p>`
  }${renderBody(message.body)}${message.attachments.map(renderAttachment)}</div></li>`;
};

const dayOf = (timestamp: number): string => {
  const day = formatDay(timestamp);
  return day === formatDay(Date.now()) ? "Today" : day;
};

/** Written by the same person, without a pause. */
const isSameRun = (message: Message, previous: Message | undefined): boolean =>
  previous !== undefined &&
  previous.isOwnMessage === message.isOwnMessage &&
  previous.senderName === message.senderName &&
  message.createdAt - previous.createdAt < SAME_RUN_MS;

const renderMessages = ({ config, messages }: ChatState): Markup[] =>
  messages.flatMap((message, index) => {
    const previous = messages[index - 1];
    const day = dayOf(message.createdAt);
    const isNewDay =
      previous !== undefined && dayOf(previous.createdAt) !== day;
    const row = message.isOwnMessage
      ? renderOwn(message)
      : renderTeam(message, {
          config,
          isNewRun: isNewDay || !isSameRun(message, previous),
        });
    return isNewDay
      ? [html`<li class="day note" data-key="${day}">${day}</li>`, row]
      : [row];
  });

const renderOutgoing = ({ body, files, id, status }: Outgoing): Markup =>
  html`<li class="own" data-key="${id}">${renderBody(body)}${files.map((file) => renderFile(file.name))}${
    status === "failed"
      ? html`<p class="error" role="alert">Not sent. <button class="text-button" type="button" data-action="resend" data-id="${id}">Try again</button></p>`
      : html`<p class="note">Sending</p>`
  }</li>`;

const renderGreeting = ({
  greetingMessage,
  organizationLogo,
  organizationName,
  welcomeMessage,
}: ChatConfig): Markup =>
  html`<li class="theirs" data-key="greeting">${workspaceLogo({ logo: organizationLogo, name: organizationName })}<div class="said greeting"><strong>${welcomeMessage}</strong>${greetingMessage && html`<p>${greetingMessage}</p>`}</div></li>`;

export const renderThread = (state: ChatState): Markup =>
  html`<ol class="thread" aria-label="Messages">${renderGreeting(state.config)}${renderMessages(state)}${state.outgoing.map(renderOutgoing)}</ol>`;

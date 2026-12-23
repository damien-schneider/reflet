import { LONGEST_DETAILS, LONGEST_TITLE } from "@reflet/widget-core/api/limits";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import { message } from "@reflet/widget-core/dom/parts";
import {
  checkIcon,
  closeIcon,
  paperclipIcon,
  warningIcon,
} from "@reflet/widget-core/icons/icons";
import { liftMark } from "@reflet/widget-core/icons/lift";
import type { SimilarIdea } from "../api/types";
import { PICTURES, SIGN_IN_TO_POST } from "../board/composer";
import type { BoardState, Draft, SentIdea } from "../board/state";
import type { PanelView } from "./panel-view";
import { signInLink } from "./panel-view";

/** When it is time to say how much room is left. */
const COUNT_FROM = 20;

const MISSING = {
  details: "Add a few details, so the team understands what you need.",
  title: "Give your idea a title.",
};

const renderSimilar = (ideas: SimilarIdea[]): Markup =>
  html`<div class="similar" data-key="similar" role="status"><p class="note">${ideas.length === 1 ? "Did you mean this idea?" : "Did you mean one of these ideas?"}</p>${ideas.map(
    (idea) =>
      html`<button class="similar-idea" type="button" data-key="${idea._id}" data-action="idea" data-id="${idea._id}"><span class="vote static">${liftMark}<span>${idea.voteCount}</span></span><span class="idea-main"><span class="idea-title">${idea.title}</span><span class="similar-action">View and vote</span></span></button>`
  )}</div>`;

const renderFiles = (files: File[]): Markup =>
  html`<ul class="files" aria-label="Pictures">${files.map(
    (file, index) =>
      html`<li class="file" data-key="${file.name}${index}"><span class="cut">${file.name}</span><button class="icon-button" type="button" data-action="detach" data-id="${index}" aria-label="Remove ${file.name}">${closeIcon}</button></li>`
  )}</ul>`;

const renderMissing = (field: keyof typeof MISSING): Markup =>
  html`<p class="error" id="missing" role="alert">${MISSING[field]}</p>`;

const renderDetails = (draft: Draft, canAttach: boolean): Markup => {
  const isMissing = draft.missing === "details";
  return html`<div><label class="label" for="details">Details</label><div class="details"><textarea class="field" id="details" rows="4" data-field="details" maxlength="${LONGEST_DETAILS}" ${isMissing && html`aria-invalid="true" aria-describedby="missing"`} ${draft.isSending && "disabled"}>${draft.details}</textarea>${
    canAttach &&
    html`<label class="icon-button attach">${paperclipIcon}<span class="sr">Add a picture</span><input class="sr" type="file" data-field="files" accept="${Object.keys(PICTURES.types).join(",")}" multiple ${draft.isSending && "disabled"}></label>`
  }</div>${isMissing && renderMissing("details")}${draft.files.length > 0 && renderFiles(draft.files)}</div>`;
};

const renderSend = (draft: Draft): Markup => {
  const hasSimilar = draft.similar.length > 0;
  const label = hasSimilar ? "Post a different idea" : "Share idea";
  return html`<button class="button wide${hasSimilar && " quiet"}" type="submit" ${draft.isSending && "disabled"}>${draft.isSending ? "Sending" : label}</button>`;
};

const renderTitle = ({ isSending, missing, title }: Draft): Markup => {
  const isMissing = missing === "title";
  const left = LONGEST_TITLE - title.length;
  const isLong = left <= COUNT_FROM;
  return html`<div><label class="label" for="idea-title">Title</label><input class="field" id="idea-title" type="text" data-field="title" maxlength="${LONGEST_TITLE}" value="${title}" autocomplete="off" data-autofocus ${isMissing && html`aria-invalid="true" aria-describedby="missing"`} ${isLong && html`aria-describedby="title-left"`} ${isSending && "disabled"}>${isMissing && renderMissing("title")}${
    isLong &&
    html`<p class="note" id="title-left">${left} ${left === 1 ? "character" : "characters"} left</p>`
  }</div>`;
};

export const renderComposer = (view: PanelView): Markup => {
  const { options, state } = view;
  const { draft } = state;
  if (options.mustSignInToPost) {
    return message({
      action: signInLink(view),
      detail: "The team only takes ideas from people who are signed in.",
      title: SIGN_IN_TO_POST,
    });
  }
  return html`<form class="form" data-form="idea" novalidate>${renderTitle(draft)}${draft.similar.length > 0 && renderSimilar(draft.similar)}${renderDetails(draft, options.allowScreenshots)}${draft.error && html`<p class="error" role="alert">${draft.error}</p>`}${renderSend(draft)}</form>`;
};

const renderPending = ({ isRetrying, pendingFiles }: SentIdea): Markup =>
  html`<div class="well pending" role="alert">${warningIcon}<p>${
    pendingFiles.length === 1
      ? "One picture wasn’t uploaded."
      : `${pendingFiles.length} pictures weren’t uploaded.`
  }</p><button class="text-button" type="button" data-action="retry-pictures" ${isRetrying && "disabled"}>${isRetrying ? "Uploading" : "Try again"}</button></div>`;

const nextStep = ({ needsApproval, sent, workspace }: BoardState): string => {
  if (sent?.isApproved) {
    return "It’s on the board now, and other people can vote for it.";
  }
  const team = workspace ? `The ${workspace.name} team` : "The team";
  return needsApproval
    ? `${team} reads it first. It shows up here once the team approves it.`
    : "It goes on the public board after a quick check.";
};

/** What happened to the idea, and what comes next. */
export const renderSent = (state: BoardState): Markup => {
  const { sent } = state;
  return html`<div class="sent"><span class="sent-mark">${checkIcon}</span><div role="status"><h3 class="sent-title">Idea sent</h3><p class="sent-text">${nextStep(state)}</p></div>${sent && sent.pendingFiles.length > 0 && renderPending(sent)}<button class="button wide" type="button" data-action="tab" data-id="list">Back to ideas</button><button class="button quiet wide" type="button" data-action="create">Share another idea</button></div>`;
};

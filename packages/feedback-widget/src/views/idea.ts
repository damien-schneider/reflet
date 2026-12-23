import { LONGEST_COMMENT } from "@reflet/widget-core/api/limits";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html, trusted } from "@reflet/widget-core/dom/markup";
import { avatar } from "@reflet/widget-core/dom/parts";
import { checkIcon } from "@reflet/widget-core/icons/icons";
import { markdownToLines } from "@reflet/widget-core/text/markdown";
import { formatAgo } from "@reflet/widget-core/text/time";
import type { Comment, Idea, Reply } from "../api/types";
import { SIGN_IN_TO_COMMENT } from "../board/open-idea";
import type { OpenIdea } from "../board/state";
import { renderStage, renderVote } from "./list";
import type { PanelView } from "./panel-view";
import { renderRemote, signInLink } from "./panel-view";

const IDEA_BONES: Markup = trusted(
  '<div role="status" aria-label="Loading the idea" class="idea-page"><div class="idea-head"><div class="bone" style="width:44px;height:58px;border-radius:12px"></div><div class="idea-main"><div class="bone" style="width:80%;height:20px"></div><div class="bone" style="width:32%;height:14px;margin-top:10px"></div></div></div><div class="bone" style="height:66px"></div></div>'
);

const COMMENT_BONES: Markup = trusted(
  '<div role="status" aria-label="Loading comments" class="reply"><div class="bone" style="width:26px;height:26px;border-radius:50%"></div><div class="idea-main"><div class="bone" style="width:40%;height:14px;margin-top:6px"></div><div class="bone" style="height:36px;margin-top:10px"></div></div></div>'
);

const renderReply = (
  reply: Reply,
  { isAnswer, team }: { isAnswer: boolean; team: string }
): Markup => {
  const place = isAnswer ? "reply answer" : "reply";
  if (reply.deletedAt) {
    return html`<li class="${place} note" data-key="${reply.id}">Comment deleted</li>`;
  }
  const name = reply.author?.name ?? "Anonymous";
  return html`<li class="${place}" data-key="${reply.id}">${avatar({ image: reply.author?.avatar, name }, 26)}<div class="reply-main"><p class="reply-head"><strong>${name}</strong>${reply.isTeam && html`<span class="team">${team}</span>`}<span class="note">${formatAgo(reply.createdAt)}</span></p><p class="reply-text">${markdownToLines(reply.body)}</p></div></li>`;
};

const renderThread =
  (team: string) =>
  (comment: Comment): Markup =>
    html`${renderReply(comment, { isAnswer: false, team })}${comment.replies.map(
      (reply) => renderReply(reply, { isAnswer: true, team })
    )}`;

const renderVoted = (idea: Idea): Markup =>
  html`<div class="voted" role="status">${checkIcon}<span>You voted for this idea.</span><button class="text-button" type="button" data-action="vote" data-id="${idea.id}">Undo</button></div>`;

const renderAbout = (idea: Idea, { options }: PanelView): Markup =>
  html`<div class="idea-head">${renderVote(idea, options)}<div class="idea-main"><h3 class="idea-heading">${idea.title}</h3>${renderStage(idea)}</div></div>${
    idea.description &&
    html`<p class="idea-text">${markdownToLines(idea.description)}</p>`
  }${idea.hasVoted && options.canVote && renderVoted(idea)}`;

const renderCommentForm = (open: OpenIdea, view: PanelView): Markup | null => {
  if (!view.options.isSignedIn) {
    // One reason to sign in at a time: the one of the last press wins.
    return view.state.notice?.kind === "sign_in"
      ? null
      : html`<div class="well notice"><p>${SIGN_IN_TO_COMMENT}</p>${signInLink(view)}</div>`;
  }
  return html`<form data-form="comment"><div class="composer"><textarea class="field" id="comment" rows="1" data-field="comment" maxlength="${LONGEST_COMMENT}" placeholder="Add a comment" aria-label="Add a comment" ${open.postError && html`aria-invalid="true" aria-describedby="comment-error"`}>${view.state.comments[open.id]}</textarea><button class="button" type="submit" ${open.isPosting && "disabled"}>${open.isPosting ? "Posting" : "Post"}</button></div>${open.postError && html`<p class="error" id="comment-error" role="alert">${open.postError}</p>`}</form>`;
};

const renderComments = (open: OpenIdea, view: PanelView): Markup => {
  const { workspace } = view.state;
  const team = workspace ? `${workspace.name} team` : "Team";
  return html`${renderRemote(open.comments, COMMENT_BONES, {
    ready: (comments) =>
      comments.length > 0
        ? html`<ul class="replies" aria-label="Comments">${comments.map(renderThread(team))}</ul>`
        : html`<p class="note">No comments yet.</p>`,
    retry: "retry-idea",
  })}${view.options.canComment && renderCommentForm(open, view)}`;
};

export const renderIdea = (view: PanelView): Markup => {
  const { open } = view.state;
  return html`${
    open &&
    renderRemote(open.idea, IDEA_BONES, {
      ready: (idea) =>
        html`<div class="idea-page">${renderAbout(idea, view)}${renderComments(open, view)}</div>`,
      retry: "retry-idea",
    })
  }`;
};

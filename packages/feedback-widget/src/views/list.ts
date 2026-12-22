import type { Markup } from "@reflet/widget-core/dom/markup";
import { html, trusted } from "@reflet/widget-core/dom/markup";
import { avatar, message } from "@reflet/widget-core/dom/parts";
import {
  caretDownIcon,
  chatIcon,
  closeIcon,
  plusIcon,
  searchIcon,
} from "@reflet/widget-core/icons/icons";
import { liftMark } from "@reflet/widget-core/icons/lift";
import { stageMark } from "@reflet/widget-core/icons/stage";
import {
  commentsText,
  formatAgo,
  votesText,
} from "@reflet/widget-core/text/time";
import type { Idea, IdeaSort } from "../api/types";
import type { IdeaList } from "../board/state";
import type { WidgetOptions } from "../config";
import type { PanelView } from "./panel-view";
import { renderRemote } from "./panel-view";

const SORT_LABELS: Record<IdeaSort, string> = {
  comments: "Most discussed",
  newest: "Newest",
  votes: "Most voted",
};
const SORTS: readonly IdeaSort[] = ["votes", "newest", "comments"];

/** An idea nobody has picked up yet says nothing about its stage. */
const QUIET_STAGES = new Set(["open", "under_review"]);

const BONES: Markup = html`<div role="status" aria-label="Loading ideas">${[
  72, 56, 64, 48,
].map(
  (width) =>
    html`<div class="idea"><div class="bone vote-bone"></div><div class="idea-main">${trusted(
      `<div class="bone" style="width:${width}%;height:16px"></div><div class="bone" style="width:32%;height:12px;margin-top:8px"></div>`
    )}</div></div>`
)}</div>`;

/** The arrow and the count. A count alone when the site turned voting off. */
export const renderVote = (idea: Idea, options: WidgetOptions): Markup =>
  options.canVote
    ? html`<button class="vote" type="button" data-action="vote" data-id="${idea.id}" aria-pressed="${String(idea.hasVoted)}" aria-label="Vote for ${idea.title}, ${votesText(idea.voteCount)}">${liftMark}<span>${idea.voteCount}</span></button>`
    : html`<div class="vote static"><span aria-hidden="true">${idea.voteCount}</span><span class="sr">${votesText(idea.voteCount)}</span></div>`;

export const renderStage = (idea: Idea): Markup | null =>
  idea.organizationStatus
    ? html`<span class="stage">${stageMark(idea.status)}${idea.organizationStatus.name}</span>`
    : null;

const renderMeta = (idea: Idea): Markup => {
  const { author } = idea;
  return html`<div class="idea-meta">${
    author?.name
      ? html`${avatar({ image: author.avatar, name: author.name }, 18)}<span class="cut">${author.name}</span>`
      : html`<span>${formatAgo(idea.createdAt)}</span>`
  }${!QUIET_STAGES.has(idea.status) && renderStage(idea)}</div>`;
};

const renderRow =
  (options: WidgetOptions) =>
  (idea: Idea): Markup =>
    html`<li class="idea" data-key="${idea.id}">${renderVote(idea, options)}<button class="idea-open" type="button" data-action="idea" data-id="${idea.id}"><span class="idea-main"><span class="idea-title">${idea.title}</span>${renderMeta(idea)}</span><span class="idea-comments"><span aria-hidden="true">${chatIcon}</span><span aria-hidden="true">${idea.commentCount}</span><span class="sr">${commentsText(idea.commentCount)}</span></span></button></li>`;

const renderNoIdea = ({ search }: IdeaList, canCreate: boolean): Markup => {
  if (search) {
    return message({
      detail: canCreate
        ? "Share it, and the team hears it from you first."
        : "Try other words.",
      role: "status",
      title: `No idea matches “${search}”`,
    });
  }
  return message({
    detail: canCreate
      ? "Tell the team what would make this better for you."
      : "Come back soon.",
    title: "No ideas yet",
  });
};

const renderTools = ({ isSearchOpen, search, sort }: IdeaList): Markup => {
  if (isSearchOpen) {
    return html`<div class="tools" data-key="search"><span class="tools-icon">${searchIcon}</span><input class="search" id="search" type="search" data-field="search" value="${search}" placeholder="Search ideas" aria-label="Search ideas" autocomplete="off" enterkeyhint="search" data-autofocus><button class="icon-button" type="button" data-action="search" aria-label="Close search">${closeIcon}</button></div>`;
  }
  return html`<div class="tools" data-key="sort"><span class="sort"><select data-field="sort" aria-label="Order of the ideas">${SORTS.map(
    (value) =>
      html`<option value="${value}" ${value === sort && "selected"}>${SORT_LABELS[value]}</option>`
  )}</select>${caretDownIcon}</span><button class="icon-button" type="button" data-action="search" aria-label="Search ideas">${searchIcon}</button></div>`;
};

const renderIdeas = ({ options, state }: PanelView, ideas: Idea[]): Markup => {
  const { list } = state;
  if (ideas.length === 0) {
    return renderNoIdea(list, options.canCreate);
  }
  return html`<ul class="${list.isRefreshing ? "ideas refreshing" : "ideas"}" aria-busy="${String(list.isRefreshing)}">${ideas.map(renderRow(options))}</ul>${
    list.hasMore &&
    html`<button class="button quiet wide" type="button" data-action="more" ${list.isLoadingMore && "disabled"}>${list.isLoadingMore ? "Loading" : "Show more"}</button>`
  }`;
};

export const renderList = (view: PanelView): Markup => {
  const { list } = view.state;
  const isEmptyBoard =
    list.ideas.status === "ready" &&
    list.ideas.data.length === 0 &&
    !list.isSearchOpen;
  return html`${!isEmptyBoard && renderTools(list)}${renderRemote(
    list.ideas,
    BONES,
    {
      ready: (ideas) => renderIdeas(view, ideas),
      retry: "retry-list",
    }
  )}`;
};

export const renderListFooter = ({ options }: PanelView): Markup | null =>
  options.canCreate
    ? html`<button class="button wide" type="button" data-action="create">${plusIcon}Share an idea</button>`
    : null;

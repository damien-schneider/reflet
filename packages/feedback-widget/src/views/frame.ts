import type { Markup } from "@reflet/widget-core/dom/markup";
import { html, NOTHING } from "@reflet/widget-core/dom/markup";
import { closeButton, workspaceLogo } from "@reflet/widget-core/dom/parts";
import { poweredBy } from "@reflet/widget-core/icons/brand";
import { arrowLeftIcon, lightbulbIcon } from "@reflet/widget-core/icons/icons";
import { countUnread } from "@reflet/widget-core/release/read-state";
import type { BoardState, Tab, View } from "../board/state";
import type { WidgetOptions } from "../config";
import { renderComposer, renderSent } from "./compose";
import { renderIdea } from "./idea";
import { renderList, renderListFooter } from "./list";
import { renderReleases, renderRoadmap } from "./news";
import type { PanelView } from "./panel-view";
import { signInLink } from "./panel-view";

const FEEDBACK = "Feedback";
const TITLES: Record<View, string> = {
  changelog: FEEDBACK,
  create: "Share an idea",
  detail: FEEDBACK,
  list: FEEDBACK,
  roadmap: FEEDBACK,
  sent: "Share an idea",
};

const CONTENT: Record<View, (view: PanelView) => Markup> = {
  changelog: ({ state }) => renderReleases(state),
  create: renderComposer,
  detail: renderIdea,
  list: renderList,
  roadmap: ({ state }) => renderRoadmap(state),
  sent: ({ state }) => renderSent(state),
};

export const renderLauncher = (options: WidgetOptions): Markup => {
  const { launcher, launcherLabel, position } = options;
  if (launcher === "hidden") {
    return NOTHING;
  }
  const side = position === "bottom-left" ? "left" : "right";
  const isIcon = launcher === "icon";
  return html`<button class="launcher ${side}${isIcon && " icon"}" type="button" data-action="open" aria-haspopup="dialog">${launcher !== "text" && lightbulbIcon}<span ${isIcon && html`class="sr"`}>${launcherLabel}</span></button>`;
};

const tabsOf = (options: WidgetOptions): { label: string; tab: Tab }[] => [
  { label: "Ideas", tab: "list" },
  ...(options.showRoadmap
    ? [{ label: "Roadmap", tab: "roadmap" as const }]
    : []),
  ...(options.showReleaseNotes
    ? [{ label: "What’s new", tab: "changelog" as const }]
    : []),
];

const unreadCount = ({ lastSeen, releases }: BoardState): number =>
  releases.status === "ready" ? countUnread(releases.data, lastSeen) : 0;

const renderTabs = ({ options, state }: PanelView): Markup | null => {
  const tabs = tabsOf(options);
  if (tabs.length < 2 || !tabs.some(({ tab }) => tab === state.view)) {
    return null;
  }
  const unread = unreadCount(state);
  return html`<nav class="tabs" aria-label="${FEEDBACK}">${tabs.map(
    ({ label, tab }) =>
      html`<button class="tab" type="button" data-action="tab" data-id="${tab}" ${tab === state.view && html`aria-current="page"`}>${label}${
        tab === "changelog" &&
        tab !== state.view &&
        unread > 0 &&
        html`<span class="unread"><span class="sr">, ${unread} new</span></span>`
      }</button>`
  )}</nav>`;
};

const renderHead = ({ config, state }: PanelView): Markup => {
  const { view, workspace } = state;
  const canGoBack = view === "create" || view === "detail";
  const logo = workspace && !canGoBack ? workspaceLogo(workspace) : null;
  return html`<header class="head">${
    canGoBack
      ? html`<button class="icon-button back" type="button" data-action="back" aria-label="Back">${arrowLeftIcon}</button>`
      : logo
  }<h2 class="head-title" id="title" tabindex="-1">${TITLES[view]}</h2>${config.mode !== "inline" && closeButton()}</header>`;
};

const renderNotice = (view: PanelView): Markup | null => {
  const { notice } = view.state;
  return (
    notice &&
    html`<div class="well notice" role="${notice.kind === "error" ? "alert" : "status"}"><p>${notice.text}</p>${notice.kind === "sign_in" && signInLink(view)}</div>`
  );
};

export const renderPanel = (view: PanelView): Markup => {
  const { config, options, state } = view;
  const isInline = config.mode === "inline";
  const side = options.position === "bottom-left" ? "left" : "right";
  const placement = isInline ? "inline" : `floating ${side}`;
  return html`<section class="panel ${placement}" data-key="panel" ${
    !isInline && html`role="dialog" aria-modal="true"`
  } aria-labelledby="title">${renderHead(view)}${renderTabs(view)}<div class="scroll view" data-key="${state.view}${state.open?.id}">${CONTENT[state.view](view)}</div>${renderNotice(view)}${state.view === "list" && renderListFooter(view)}${poweredBy(state.isBrandingHidden)}</section>`;
};

import { BASE_CSS, DEVICES_CSS } from "../theme/base-css";
import type { WidgetTheme } from "../theme/theme-css";
import { themeCss } from "../theme/theme-css";
import type { WidgetKind } from "./corners";
import { shareCorners } from "./corners";

export interface WidgetHost {
  element: HTMLElement;
  remove: () => void;
  root: ShadowRoot;
  /** Applies a color and a theme, now and again when they change. */
  setTheme: (options: { color?: string | null; theme: WidgetTheme }) => void;
  /** Where the widget draws. */
  view: HTMLElement;
}

interface HostOptions {
  /** Styles only this widget needs. */
  css: string;
  id: string;
  kind: WidgetKind;
  /** An element of the page to live in, instead of floating above the page. */
  target?: HTMLElement | null;
}

const KEY_EVENTS = ["keydown", "keypress", "keyup"] as const;

const createElement = ({ id, target }: HostOptions): HTMLElement => {
  const element = document.createElement("div");
  element.id = id;
  if (target) {
    target.replaceChildren(element);
  } else {
    element.dataset.floating = "";
    document.body.append(element);
  }
  return element;
};

/** A place on somebody else's page where neither side can disturb the other. */
export const createHost = (options: HostOptions): WidgetHost => {
  const element = createElement(options);
  const root = element.attachShadow({ mode: "closed" });
  // Seen from the page, a key typed in our field comes from a plain element,
  // and would set off the shortcuts of the site.
  for (const type of KEY_EVENTS) {
    root.addEventListener(type, (event) => event.stopPropagation());
  }
  const theme = document.createElement("style");
  const styles = document.createElement("style");
  styles.textContent = BASE_CSS + options.css + DEVICES_CSS;
  const view = document.createElement("div");
  root.append(theme, styles, view);
  const leaveCorners = options.target
    ? null
    : shareCorners({ host: element, kind: options.kind, root });
  return {
    element,
    remove: () => {
      element.remove();
      leaveCorners?.();
    },
    root,
    setTheme: (next) => {
      theme.textContent = themeCss(next);
    },
    view,
  };
};

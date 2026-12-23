import type { Release } from "@reflet/widget-core/release/release";
import { onTestFinished, vi } from "vitest";
import type { ChangelogWidgetConfig } from "../types";
import { RefletChangelogWidget } from "../widget";

export const KEY = "fb_pub_test";
export const SEEN = `reflet_changelog_seen_${KEY}`;

export const release = (
  id: string,
  publishedAt: number,
  extra: Partial<Release> = {}
): Release => ({
  description: `About ${id}`,
  id,
  items: [],
  publishedAt,
  title: `Release ${id}`,
  ...extra,
});

export const settle = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

type Answer = Record<string, unknown> | unknown[] | number;

interface Server {
  config: Answer;
  releases: Answer;
}

/** A number is a refusal with that status. */
const respond = (answer: Answer): Response =>
  typeof answer === "number"
    ? Response.json({ error: "Refused" }, { status: answer })
    : Response.json(answer);

const attachShadow = Element.prototype.attachShadow;

/** The widget on a page, with a server that answers what a test tells it to. */
export const mountChangelog = async (
  config: Partial<ChangelogWidgetConfig> = {},
  answers: Partial<Server> = {}
) => {
  let root: ShadowRoot | undefined;
  vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function open(
    this: Element,
    init
  ) {
    root = attachShadow.call(this, init);
    return root;
  });
  const server: Server = {
    config: {
      hideBranding: false,
      isPublic: true,
      workspace: { name: "Acme", slug: "acme" },
    },
    releases: [release("b", 200), release("a", 100)],
    ...answers,
  };
  vi.stubGlobal("fetch", (url: string) => {
    const { pathname } = new URL(url);
    return Promise.resolve(
      respond(
        pathname === "/api/v1/widget/config" ? server.config : server.releases
      )
    );
  });
  const widget = new RefletChangelogWidget({ publicKey: KEY, ...config });
  onTestFinished(() => widget.destroy());
  await widget.init();
  const find = (selector: string) =>
    root?.querySelector<HTMLElement>(selector) ?? null;
  return {
    find,
    get: (selector: string): HTMLElement => {
      const element = find(selector);
      if (!element) {
        throw new Error(`Nothing matches ${selector}`);
      }
      return element;
    },
    root: () => root,
    server,
    text: (selector: string) => find(selector)?.textContent?.trim() ?? "",
    widget,
  };
};

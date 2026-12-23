import { vi } from "vitest";
import type { Idea } from "../api/types";
import type { WidgetConfig } from "../config";
import { mountWidget } from "./survey-harness";

export const idea = (overrides: Partial<Idea> = {}): Idea => ({
  author: { name: "Sofia Klein" },
  commentCount: 2,
  createdAt: Date.now(),
  description: "We work nights.",
  hasVoted: false,
  id: "fb_1",
  organizationStatus: { name: "Open" },
  status: "open",
  title: "Dark mode",
  voteCount: 47,
  ...overrides,
});

type Answer = (url: URL, body: unknown) => Promise<Response> | Response;

const json =
  (data: unknown): Answer =>
  () =>
    Response.json(data);

const WORKSPACE_ANSWERS: Record<string, Answer> = {
  "/api/v1/feedback/changelog": json([]),
  "/api/v1/feedback/comments": json([]),
  "/api/v1/feedback/create": json({ feedbackId: "fb_new", isApproved: false }),
  "/api/v1/feedback/list": json({ hasMore: false, items: [idea()] }),
  "/api/v1/feedback/similar": json([]),
  "/api/v1/surveys/eligible": json({ surveys: [] }),
  "/api/v1/widget/config": json({
    hideBranding: false,
    isPublic: true,
    workspace: { name: "Acme", slug: "acme" },
  }),
};

export const refuse =
  (status: number, error = "Refused"): Answer =>
  () =>
    Response.json({ error }, { status });

/** Stands in for Reflet. `answers` replace what a normal workspace says. */
export const stubBoard = (answers: Record<string, Answer> = {}) => {
  const requests: { body: unknown; path: string; query: URLSearchParams }[] =
    [];
  const all = { ...WORKSPACE_ANSWERS, ...answers };
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const body: unknown =
        typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
      requests.push({ body, path: url.pathname, query: url.searchParams });
      const answer = all[url.pathname] ?? refuse(404);
      return Promise.resolve().then(() => answer(url, body));
    })
  );
  return {
    requestsTo: (path: string) =>
      requests.filter((request) => request.path === path),
  };
};

/** The panel, open, with a visitor the site has signed in unless told otherwise. */
export const openBoard = async (config: Partial<WidgetConfig> = {}) => {
  const { root, widget } = await mountWidget({
    userToken: "signed",
    ...config,
  });
  widget.open();
  await vi.waitFor(() => {
    if (root.querySelector('[aria-label="Loading ideas"]')) {
      throw new Error("Still loading");
    }
  });
  return { root, widget };
};

export const button = (root: ShadowRoot, name: string): HTMLButtonElement => {
  const found = [...root.querySelectorAll("button")].find(
    (element) =>
      (element.getAttribute("aria-label") ?? element.textContent)?.trim() ===
      name
  );
  if (!found) {
    throw new Error(`No button is called ${name}`);
  }
  return found;
};

export const submit = (root: ShadowRoot): void => {
  root
    .querySelector("form")
    ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
};

export const cleanUp = (): void => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  localStorage.clear();
};

import { afterEach, describe, expect, it, vi } from "vitest";
import type { WidgetConfig } from "../types";
import { click, mountWidget, typeInto } from "./survey-harness";

const ORG_COLOR = "#ff0000";

interface ApiOverrides {
  changelog?: () => Response;
  create?: () => Promise<Response>;
  hideBranding?: boolean;
}

function stubApi(overrides: ApiOverrides = {}): void {
  const routes: Record<string, () => Response | Promise<Response>> = {
    "/api/v1/feedback": () =>
      Response.json({
        hideBranding: overrides.hideBranding ?? false,
        id: "org_1",
        isPublic: true,
        name: "Acme",
        primaryColor: ORG_COLOR,
        slug: "acme",
        statuses: [],
      }),
    "/api/v1/feedback/changelog":
      overrides.changelog ??
      (() =>
        Response.json([
          { id: "r1", items: [], title: "Dark mode", version: "2.0" },
        ])),
    "/api/v1/feedback/create":
      overrides.create ??
      (() =>
        Promise.resolve(
          Response.json({ feedbackId: "fb_new", isApproved: false })
        )),
    "/api/v1/feedback/list": () =>
      Response.json({
        hasMore: false,
        items: [
          {
            author: null,
            boardStatus: null,
            commentCount: 0,
            createdAt: Date.now(),
            description: "",
            hasVoted: false,
            id: "fb_1",
            isPinned: false,
            status: "open",
            tags: [],
            title: "Existing idea",
            voteCount: 3,
          },
        ],
        total: 1,
      }),
    "/api/v1/feedback/roadmap": () =>
      Response.json({
        lanes: [
          {
            color: "#3b82f6",
            id: "s1",
            items: [{ id: "fb_2", title: "Offline sync", voteCount: 5 }],
            name: "Planned",
          },
        ],
      }),
    "/api/v1/surveys/eligible": () => Response.json({ surveys: [] }),
  };
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const route = routes[new URL(String(input)).pathname];
      return Promise.resolve(
        route
          ? route()
          : Response.json({ error: "Unexpected" }, { status: 404 })
      );
    })
  );
}

async function mountInline(config: Partial<WidgetConfig> = {}) {
  const target = document.createElement("div");
  target.id = "reflet-target";
  document.body.append(target);
  const { root } = await mountWidget({
    mode: "inline",
    targetId: "reflet-target",
    ...config,
  });
  return root;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("feedback widget configuration", () => {
  it("keeps voting and submitting when the snippet passes no features", async () => {
    stubApi();
    const root = await mountInline({ features: undefined });

    expect(root.querySelector(".reflet-vote-btn")).not.toBeNull();
    expect(root.querySelector('[data-action="create"]')).not.toBeNull();
  });

  it("only overrides the feature toggles the host names", async () => {
    stubApi();
    const root = await mountInline({ features: { roadmap: true } });

    expect(root.querySelector('[data-view="roadmap"]')).not.toBeNull();
    expect(root.querySelector(".reflet-vote-btn")).not.toBeNull();
  });

  it("uses the organization color when the host sets none", async () => {
    stubApi();
    const root = await mountInline();

    expect(root.querySelector("style")?.textContent).toContain(ORG_COLOR);
  });

  it("hides the Reflet badge only when the organization turned it off", async () => {
    stubApi({ hideBranding: true });
    const hidden = await mountInline();
    expect(hidden.querySelector(".reflet-footer")).toBeNull();

    vi.restoreAllMocks();
    document.body.innerHTML = "";
    stubApi({ hideBranding: false });
    const shown = await mountInline();
    expect(shown.querySelector(".reflet-footer")?.textContent).toContain(
      "Reflet"
    );
  });
});

describe("feedback widget roadmap and changelog tabs", () => {
  it("shows roadmap lanes instead of the feedback list", async () => {
    stubApi();
    const root = await mountInline({ features: { roadmap: true } });

    click(root, '[data-view="roadmap"]');

    await vi.waitFor(() => expect(root.textContent).toContain("Offline sync"));
    expect(root.textContent).not.toContain("Existing idea");
    expect(
      root.querySelector('[data-view="roadmap"]')?.getAttribute("aria-current")
    ).toBe("page");
  });

  it("offers a retry when the changelog fails to load", async () => {
    let failing = true;
    stubApi({
      changelog: () =>
        failing
          ? Response.json({ error: "Down" }, { status: 500 })
          : Response.json([
              { id: "r1", items: [], title: "Dark mode", version: "2.0" },
            ]),
    });
    const root = await mountInline({ features: { changelog: true } });

    click(root, '[data-view="changelog"]');
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toContain(
        "Couldn’t load the changelog."
      )
    );

    failing = false;
    click(root, '[data-action="retry-changelog"]');
    await vi.waitFor(() => expect(root.textContent).toContain("Dark mode"));
  });
});

describe("feedback widget submission", () => {
  function submit(root: ShadowRoot, title: string): void {
    click(root, '[data-action="create"]');
    typeInto(root.querySelector("#feedback-title"), title);
    typeInto(root.querySelector("#feedback-description"), "More details");
    root
      .querySelector('[data-form="create"]')
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }

  it("shows progress, then confirms that unapproved feedback awaits review", async () => {
    const pending: { respond?: (response: Response) => void } = {};
    stubApi({
      // A pending response holds the form in its submitting state.
      create: () =>
        new Promise((resolve) => {
          pending.respond = resolve;
        }),
    });
    const root = await mountInline({ userToken: "token" });

    submit(root, "New idea");
    const submitButton = root.querySelector<HTMLButtonElement>(
      ".reflet-form button[type='submit']"
    );
    expect(submitButton?.disabled).toBe(true);
    expect(submitButton?.textContent).toBe("Submitting…");

    await vi.waitFor(() => expect(pending.respond).toBeDefined());
    pending.respond?.(
      Response.json({ feedbackId: "fb_new", isApproved: false })
    );
    await vi.waitFor(() =>
      expect(root.querySelector('[role="status"]')?.textContent).toContain(
        "once the team approves it"
      )
    );
  });

  it("keeps what the visitor typed when the submission fails", async () => {
    stubApi({
      create: () =>
        Promise.resolve(
          Response.json({ error: "Title is too long" }, { status: 400 })
        ),
    });
    const root = await mountInline({ userToken: "token" });

    submit(root, "Typed title");

    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        "Title is too long"
      )
    );
    expect(root.querySelector<HTMLInputElement>("#feedback-title")?.value).toBe(
      "Typed title"
    );
    expect(
      root.querySelector<HTMLTextAreaElement>("#feedback-description")?.value
    ).toBe("More details");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { button, cleanUp, openBoard, stubBoard } from "./board-harness";
import { mountWidget } from "./survey-harness";

const CHANGELOG = "/api/v1/feedback/changelog";
const ROADMAP = "/api/v1/feedback/roadmap";
const DAY = 86_400_000;

const lane = (semanticStatus: string, count = 1) => ({
  id: semanticStatus,
  items: Array.from({ length: count }, (_, index) => ({
    id: `${semanticStatus}_${index}`,
    title: `Idea ${semanticStatus} ${index}`,
    voteCount: index,
  })),
  name: semanticStatus,
  semanticStatus,
});

const release = (id: string, publishedAt: number) => ({
  id,
  items: [],
  publishedAt,
  title: `Release ${id}`,
});

const tab = (root: ShadowRoot, id: string) =>
  root.querySelector<HTMLButtonElement>(`.tab[data-id="${id}"]`);

afterEach(cleanUp);

describe("the tabs", () => {
  it("follow the workspace settings, and the page before them", async () => {
    const config = () =>
      Response.json({
        isPublic: true,
        widget: { showReleaseNotes: false, showRoadmap: false },
      });
    stubBoard({ "/api/v1/widget/config": config });
    const none = await openBoard();
    expect(none.root.querySelector("nav")).toBeNull();
    cleanUp();

    stubBoard({ "/api/v1/widget/config": config });
    const { root } = await openBoard({ features: { roadmap: true } });
    expect(tab(root, "roadmap")).not.toBeNull();
    expect(tab(root, "changelog")).toBeNull();
  });

  it("can be opened by name", async () => {
    stubBoard({ [ROADMAP]: () => Response.json({ lanes: [] }) });
    const { root, widget } = await openBoard();

    widget.open("roadmap");

    expect(tab(root, "roadmap")?.getAttribute("aria-current")).toBe("page");
    await vi.waitFor(() =>
      expect(root.textContent).toContain("Nothing on the roadmap yet")
    );
  });
});

describe("the roadmap", () => {
  it("shows what is decided, and sends to the board for the rest", async () => {
    stubBoard({
      [ROADMAP]: () =>
        Response.json({
          lanes: [lane("open", 3), lane("planned", 7), lane("closed")],
        }),
    });
    const { root, widget } = await openBoard();

    widget.open("roadmap");
    await vi.waitFor(() =>
      expect(root.querySelectorAll(".lane-item")).toHaveLength(5)
    );
    expect(root.querySelectorAll(".lane")).toHaveLength(1);
    await vi.waitFor(() =>
      expect(root.querySelector<HTMLAnchorElement>("a.button")?.href).toBe(
        "https://reflet.test/acme/roadmap"
      )
    );
  });
});

describe("release notes", () => {
  it("carry a mark until they are read, also on the next visit", async () => {
    const now = Date.now();
    const answers = {
      [CHANGELOG]: () =>
        Response.json([release("b", now), release("a", now - DAY)]),
    };
    localStorage.setItem("reflet_changelog_seen_fb_pub_test", `${now - DAY}`);
    stubBoard(answers);
    const { root, widget } = await openBoard();
    await vi.waitFor(() =>
      expect(tab(root, "changelog")?.textContent).toContain("1 new")
    );

    tab(root, "changelog")?.click();
    await vi.waitFor(() =>
      expect(root.querySelectorAll(".release-new")).toHaveLength(1)
    );
    tab(root, "list")?.click();
    expect(tab(root, "changelog")?.textContent).not.toContain("1 new");
    widget.destroy();

    stubBoard(answers);
    const next = await openBoard();
    expect(tab(next.root, "changelog")?.textContent).not.toContain("1 new");
  });

  it("are still new when the widget opens on them", async () => {
    const now = Date.now();
    localStorage.setItem("reflet_changelog_seen_fb_pub_test", `${now - DAY}`);
    const { requestsTo } = stubBoard({
      [CHANGELOG]: () => Response.json([release("a", now)]),
    });
    const { root, widget } = await mountWidget();
    widget.open("changelog");
    await vi.waitFor(() => expect(root.textContent).toContain("Release a"));
    await vi.waitFor(() =>
      expect(requestsTo("/api/v1/feedback/list")).toHaveLength(1)
    );

    expect(requestsTo(CHANGELOG)).toHaveLength(1);
    expect(root.querySelectorAll(".release-new")).toHaveLength(1);
  });

  it("can be asked for again when they fail", async () => {
    let isDown = true;
    stubBoard({
      [CHANGELOG]: () =>
        isDown
          ? Response.json({ error: "Down" }, { status: 500 })
          : Response.json([release("a", 1)]),
    });
    const { root, widget } = await openBoard();
    widget.open("changelog");
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toContain(
        "The release notes didn’t load."
      )
    );

    isDown = false;
    button(root, "Try again").click();
    await vi.waitFor(() => expect(root.textContent).toContain("Release a"));
  });
});

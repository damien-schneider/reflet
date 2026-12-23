import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY,
  mountChangelog,
  release,
  SEEN,
  settle,
} from "./changelog-harness";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("the card", () => {
  it("shows the newest release somebody has not seen", async () => {
    const page = await mountChangelog();
    expect(page.text(".card .release-title")).toBe("Release b");
    expect(page.text(".card-open")).toBe("See 2 updates");
  });

  it("stays away once dismissed, also on the next visit", async () => {
    const page = await mountChangelog();
    page.get("[data-action=dismiss]").click();
    expect(page.find(".card")).toBeNull();
    expect(localStorage.getItem(SEEN)).toBe("200");
    const next = await mountChangelog();
    expect(next.find(".card")).toBeNull();
    expect(next.widget.getUnreadCount()).toBe(0);
  });

  it("only shows what came out since the last visit", async () => {
    localStorage.setItem(SEEN, "100");
    const page = await mountChangelog();
    expect(page.text(".card-open")).toBe("Read more");
    expect(page.widget.getUnreadCount()).toBe(1);
  });

  it("goes to the corner the page asks for, then the workspace", async () => {
    const config = {
      hideBranding: false,
      isPublic: true,
      widget: { position: "bottom-left" },
    };
    const left = await mountChangelog({}, { config });
    expect(left.find(".card.left")).not.toBeNull();
    const right = await mountChangelog(
      { position: "bottom-right" },
      { config }
    );
    expect(right.find(".card.right")).not.toBeNull();
  });
});

describe("the panel", () => {
  it("marks what is new until it closes, and gives the keyboard back", async () => {
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    localStorage.setItem(SEEN, "100");
    const page = await mountChangelog({ mode: "popup" });
    page.widget.open();
    expect(page.root()?.activeElement?.textContent).toBe("What’s new");
    expect(page.root()?.querySelectorAll(".release-new")).toHaveLength(1);
    expect(page.widget.getUnreadCount()).toBe(0);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(page.find(".panel")).toBeNull();
    expect(document.activeElement).toBe(button);
    page.widget.open();
    expect(page.find(".release-new")).toBeNull();
  });

  it("links each release to its notes on the board", async () => {
    const page = await mountChangelog();
    page.widget.open();
    expect(page.get(".release-link").getAttribute("href")).toBe(
      "https://reflet.test/acme/changelog#release-b"
    );
  });

  it("hands a picked release to the page that asks for it", async () => {
    const onEntryClick = vi.fn();
    const page = await mountChangelog({ onEntryClick });
    page.widget.open();
    page.get("[data-action=release]").click();
    expect(onEntryClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "b" })
    );
  });

  it("offers another try when the notes do not load", async () => {
    const page = await mountChangelog({}, { releases: 500 });
    expect(page.find(".card")).toBeNull();
    page.widget.open();
    expect(page.text("[role=alert]")).toContain(
      "The release notes didn’t load."
    );
    page.server.releases = [release("a", 100)];
    page.get("[data-action=retry]").click();
    await settle();
    expect(page.text(".release-title")).toBe("Release a");
    expect(page.widget.getUnreadCount()).toBe(0);
  });

  it("opens by itself only when something is new", async () => {
    const page = await mountChangelog({ autoOpenForNew: true });
    expect(page.find(".panel")).not.toBeNull();
    const next = await mountChangelog({ autoOpenForNew: true });
    expect(next.find(".panel")).toBeNull();
  });
});

describe("an element of the page", () => {
  const addTrigger = () => {
    document.body.innerHTML =
      '<a href="/notes" data-reflet-changelog>News<span data-reflet-changelog-badge></span></a>';
    const trigger = document.querySelector("a");
    const badge = document.querySelector("span");
    if (!(trigger && badge)) {
      throw new Error("The page is missing its trigger");
    }
    return { badge, trigger };
  };

  it("counts what is new and opens the notes", async () => {
    const { badge, trigger } = addTrigger();
    const page = await mountChangelog({ mode: "trigger" });
    expect(badge.textContent).toBe("2");
    expect(page.find(".card")).toBeNull();
    trigger.click();
    expect(page.find(".panel")).not.toBeNull();
    expect(badge.style.display).toBe("none");
  });

  it.each([
    ["the notes are private", { hideBranding: false, isPublic: false }],
    ["the key is refused", 401],
  ])("keeps its own link when %s", async (_reason, config) => {
    vi.spyOn(console, "error").mockReturnValue(undefined);
    const { trigger } = addTrigger();
    await mountChangelog({ mode: "trigger" }, { config });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    trigger.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });
});

describe("the badge", () => {
  it("is hidden where the workspace pays for it, and shown when unknown", async () => {
    const paid = await mountChangelog(
      {},
      { config: { hideBranding: true, isPublic: true } }
    );
    paid.widget.open();
    expect(paid.find(".powered")).toBeNull();
    const unknown = await mountChangelog({}, { config: 500 });
    unknown.widget.open();
    expect(unknown.find(".powered")).not.toBeNull();
  });
});

describe("window.Reflet", () => {
  it("keeps the commands another widget left there", async () => {
    const other = vi.fn();
    vi.stubGlobal("Reflet", other);
    const { widget } = await mountChangelog();
    const { registerCommands } = await import("../commands");
    registerCommands(widget);
    window.Reflet?.("identify", 1);
    expect(other).toHaveBeenCalledWith("identify", 1);
    expect(window.Reflet?.("get_unread_changelog_count")).toBe(2);
    window.Reflet?.("open_changelog");
    expect(localStorage.getItem(`reflet_changelog_seen_${KEY}`)).toBe("200");
    expect(other).toHaveBeenCalledTimes(1);
  });
});

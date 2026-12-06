import { afterEach, describe, expect, it, vi } from "vitest";
import { RefletChangelogWidget } from "../widget";

const CHANGELOG = [{ id: "r1", items: [], title: "Dark mode", version: "2.0" }];

function stubApi(config: () => Promise<Response>): void {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string) => {
      if (input.endsWith("/api/v1/feedback")) {
        return config();
      }
      return Promise.resolve(Response.json(CHANGELOG));
    })
  );
}

/** Starts the widget with the panel open and returns its closed shadow root. */
function openWidget(): { init: Promise<void>; root: ShadowRoot } {
  const roots: ShadowRoot[] = [];
  const attachShadow = Element.prototype.attachShadow;
  vi.spyOn(Element.prototype, "attachShadow").mockImplementation(function (
    this: Element,
    init: ShadowRootInit
  ) {
    const created = attachShadow.call(this, init);
    roots.push(created);
    return created;
  });
  const widget = new RefletChangelogWidget({ publicKey: "pk_test" });
  const init = widget.init();
  widget.open();
  const [root] = roots;
  if (!root) {
    throw new Error("The widget did not create a shadow root");
  }
  return { init, root };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const badgeShown = (root: ShadowRoot) =>
  root.textContent?.includes("Powered by") ?? false;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("changelog widget branding", () => {
  it("keeps the badge hidden until the organization config arrives", async () => {
    let answerConfig: (response: Response) => void = () => undefined;
    stubApi(
      () =>
        new Promise<Response>((resolve) => {
          answerConfig = resolve;
        })
    );
    const { init, root } = openWidget();
    await settle();
    expect(root.textContent).toContain("Dark mode");
    expect(badgeShown(root)).toBe(false);

    answerConfig(Response.json({ hideBranding: false }));
    await init;
    expect(badgeShown(root)).toBe(true);
  });

  it("never shows the badge when the organization hides branding", async () => {
    stubApi(() => Promise.resolve(Response.json({ hideBranding: true })));
    const { init, root } = openWidget();
    await init;
    expect(root.textContent).toContain("Dark mode");
    expect(badgeShown(root)).toBe(false);
  });

  it("shows the badge when the config request fails", async () => {
    stubApi(() =>
      Promise.resolve(Response.json({ error: "boom" }, { status: 500 }))
    );
    const failed = openWidget();
    await failed.init;
    expect(badgeShown(failed.root)).toBe(true);
  });

  it("shows the badge when the config request cannot reach Reflet", async () => {
    stubApi(() => Promise.reject(new TypeError("Failed to fetch")));
    const offline = openWidget();
    await offline.init;
    expect(badgeShown(offline.root)).toBe(true);
  });
});

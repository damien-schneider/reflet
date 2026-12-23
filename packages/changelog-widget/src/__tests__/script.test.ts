import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadScript = async (attributes: Record<string, string>) => {
  const script = document.createElement("script");
  for (const [name, value] of Object.entries(attributes)) {
    script.setAttribute(name, value);
  }
  vi.spyOn(document, "currentScript", "get").mockReturnValue(script);
  await import("../index");
};

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ entries: [] }))
  );
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  Reflect.deleteProperty(window, "__refletChangelogWidgetInstance");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the script tag", () => {
  it("starts with the settings written on it", async () => {
    await loadScript({ "data-public-key": "fb_pub_1" });
    expect(window.__refletChangelogWidgetInstance).toBeDefined();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("says how to start when there is no key", async () => {
    await loadScript({});
    expect(window.__refletChangelogWidgetInstance).toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("needs a public key")
    );
  });

  it("waits in silence for reflet-sdk to start it", async () => {
    await loadScript({ "data-manual": "" });
    expect(window.RefletChangelogWidget).toBeDefined();
    expect(window.__refletChangelogWidgetInstance).toBeUndefined();
    expect(console.error).not.toHaveBeenCalled();
  });
});

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChangelogWidget } from "../react-changelog-widget";

function installWidgetScript() {
  const configs: object[] = [];
  const destroy = vi.fn();
  class FakeWidget {
    close = vi.fn();
    destroy = destroy;
    getUnreadCount = () => 0;
    init = vi.fn(() => Promise.resolve());
    markAsRead = vi.fn();
    open = vi.fn();
    constructor(config: object) {
      configs.push(config);
    }
  }
  window.RefletChangelogWidget = FakeWidget;
  return { configs, destroy };
}

const widgetScripts = () => [
  ...document.querySelectorAll<HTMLScriptElement>(
    'script[src*="reflet-changelog"]'
  ),
];

afterEach(() => {
  cleanup();
  window.RefletChangelogWidget = undefined;
  for (const script of widgetScripts()) {
    script.remove();
  }
});

describe("ChangelogWidget", () => {
  it("starts the widget the page already loaded, with its defaults", () => {
    const { configs, destroy } = installWidgetScript();
    const { rerender, unmount } = render(<ChangelogWidget publicKey="pk" />);
    expect(configs).toEqual([
      expect.objectContaining({
        mode: "card",
        position: undefined,
        publicKey: "pk",
        theme: "light",
      }),
    ]);
    expect(widgetScripts()).toEqual([]);

    rerender(<ChangelogWidget publicKey="pk" />);
    expect(configs).toHaveLength(1);
    rerender(<ChangelogWidget publicKey="pk" theme="dark" />);
    expect(configs).toHaveLength(2);
    expect(destroy).toHaveBeenCalledTimes(1);

    unmount();
    expect(destroy).toHaveBeenCalledTimes(2);
  });

  it("loads one script for every widget, and leaves the starting to React", () => {
    const { unmount } = render(
      <>
        <ChangelogWidget publicKey="pk" />
        <ChangelogWidget publicKey="other" />
      </>
    );
    const [script, ...others] = widgetScripts();
    expect(others).toEqual([]);
    expect(script?.src).toBe(
      "https://www.reflet.app/widget/reflet-changelog.v1.js"
    );
    expect(script?.dataset.manual).toBe("");

    const { configs, destroy } = installWidgetScript();
    script?.dispatchEvent(new Event("load"));
    expect(configs).toEqual([
      expect.objectContaining({ publicKey: "pk" }),
      expect.objectContaining({ publicKey: "other" }),
    ]);

    unmount();
    expect(destroy).toHaveBeenCalledTimes(2);
  });

  it("starts nothing for a widget that left before the script arrived", () => {
    const { unmount } = render(<ChangelogWidget publicKey="pk" />);
    const [script] = widgetScripts();
    unmount();
    const { configs } = installWidgetScript();
    script?.dispatchEvent(new Event("load"));
    expect(configs).toEqual([]);
  });
});

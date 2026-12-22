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
        position: "bottom-right",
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

  it("loads the script once and starts when it arrives", () => {
    const { unmount } = render(
      <>
        <ChangelogWidget publicKey="pk" />
        <ChangelogWidget publicKey="other" />
      </>
    );
    const [script, ...others] = widgetScripts();
    expect(others).toEqual([]);

    const { configs, destroy } = installWidgetScript();
    script?.dispatchEvent(new Event("load"));
    expect(configs).toEqual([expect.objectContaining({ publicKey: "pk" })]);

    unmount();
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});

import { afterEach, expect, it, vi } from "vitest";
import { RefletWidget } from "../widget";

const CONFIG = {
  autoOpen: false,
  organizationName: "Acme",
  position: "bottom-right",
  primaryColor: "#59724b",
  showLauncher: true,
  welcomeMessage: "Hi there!",
  widgetId: "acme",
  zIndex: 1,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("shows somebody who never wrote an empty chat, not a spinner", async () => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false }))
  );
  vi.stubGlobal(
    "fetch",
    vi.fn((_url: string, init: { body: string }) =>
      Promise.resolve(
        Response.json({
          status: "success",
          value: init.body.includes("getConfig") ? CONFIG : null,
        })
      )
    )
  );
  // The widget keeps its root closed, so read it as it is made.
  const attachShadow = vi.spyOn(HTMLElement.prototype, "attachShadow");
  const widget = new RefletWidget("acme");
  await widget.init();
  await widget.open();

  const root = attachShadow.mock.results[0]?.value;
  expect(root.querySelector(".reflet-window")).not.toBeNull();
  expect(root.querySelector(".reflet-loading")).toBeNull();
  widget.destroy();
});

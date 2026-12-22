import { afterEach, describe, expect, it, vi } from "vitest";
import { button, cleanUp, openBoard, refuse, stubBoard } from "./board-harness";
import { mountWidget } from "./survey-harness";

const settings = (widget: Record<string, unknown>, rest = {}) => ({
  "/api/v1/widget/config": () =>
    Response.json({ isPublic: true, ...rest, widget }),
});

afterEach(cleanUp);

describe("the button on the page", () => {
  it("looks the way the team set it up", async () => {
    stubBoard(
      settings(
        { label: "Ideas?", launcher: "text", position: "bottom-left" },
        { primaryColor: "#ff0000" }
      )
    );
    const { root } = await mountWidget();
    const launcher = button(root, "Ideas?");

    expect(launcher.classList.contains("left")).toBe(true);
    expect(launcher.querySelector("svg")).toBeNull();
    expect(root.querySelector("style")?.textContent).toContain(
      "--rf-action:#ff0000"
    );
  });

  it("follows the page when the page says otherwise", async () => {
    stubBoard(
      settings({ position: "bottom-left" }, { primaryColor: "#ff0000" })
    );
    const { root } = await mountWidget({
      position: "bottom-right",
      primaryColor: "#00aa00",
    });

    expect(button(root, "Feedback").classList.contains("right")).toBe(true);
    expect(root.querySelector("style")?.textContent).toContain("#00aa00");
  });

  it("keeps its name when it only shows an icon", async () => {
    stubBoard(settings({ launcher: "icon" }));
    const { root } = await mountWidget();

    expect(button(root, "Feedback").querySelector(".sr")).not.toBeNull();
  });

  it("stays away when it is hidden or off, and the page can still open the panel", async () => {
    for (const widget of [{ launcher: "hidden" }, { enabled: false }]) {
      stubBoard(settings(widget));
      const { root } = await openBoard();

      expect(root.querySelector(".launcher")).toBeNull();
      expect(root.querySelector('[role="dialog"]')).not.toBeNull();
      cleanUp();
    }
  });

  it("starts with the defaults when Reflet cannot be reached", async () => {
    stubBoard({ "/api/v1/widget/config": refuse(503) });
    const { root } = await mountWidget();

    expect(button(root, "Feedback")).toBeDefined();
  });

  it("tells the developer about a refused key, and the visitor nothing", async () => {
    const complain = vi.spyOn(console, "error").mockReturnValue();
    stubBoard({ "/api/v1/widget/config": refuse(401, "Invalid API key") });
    const { root } = await mountWidget();

    expect(root.querySelector("button")).toBeNull();
    expect(complain.mock.calls[0]?.[0]).toContain("Invalid API key");
  });

  it("asks for nothing but its settings until it is opened", async () => {
    const { requestsTo } = stubBoard();
    const { widget } = await mountWidget();
    expect(requestsTo("/api/v1/feedback/list")).toHaveLength(0);
    expect(requestsTo("/api/v1/widget/config")).toHaveLength(1);

    widget.open();
    widget.close();
    widget.open();
    expect(requestsTo("/api/v1/feedback/list")).toHaveLength(1);
  });
});

describe("the open panel", () => {
  it("moves the keyboard in, and back to the button", async () => {
    stubBoard();
    const onClose = vi.fn();
    const { root } = await mountWidget({ onClose });

    button(root, "Feedback").click();
    expect(root.activeElement?.textContent).toBe("Feedback");
    expect(
      root.querySelector('[role="dialog"]')?.getAttribute("aria-modal")
    ).toBe("true");

    root.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        composed: true,
        key: "Escape",
      })
    );
    expect(onClose).toHaveBeenCalledOnce();
    expect(root.activeElement).toBe(button(root, "Feedback"));
  });

  it("shows the Reflet badge unless the workspace turned it off", async () => {
    stubBoard({
      "/api/v1/widget/config": () =>
        Response.json({ hideBranding: true, isPublic: true }),
    });
    const hidden = await openBoard();
    expect(hidden.root.textContent).not.toContain("Powered by");
    cleanUp();

    stubBoard();
    const shown = await openBoard();
    expect(shown.root.textContent).toContain("Powered by");
  });

  it("lives in the page without a close button when it is inline", async () => {
    stubBoard();
    document.body.innerHTML = `<div id="here"></div>`;
    const { root, widget } = await mountWidget({
      mode: "inline",
      targetId: "here",
    });

    await vi.waitFor(() => expect(root.textContent).toContain("Dark mode"));
    expect(root.querySelector('[role="dialog"], .launcher')).toBeNull();
    expect(root.querySelector('[data-action="close"]')).toBeNull();
    expect(root.activeElement).toBeNull();

    widget.destroy();
    expect(document.querySelector("#here")?.childElementCount).toBe(0);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHost } from "../dom/host";
import { ModalFocus } from "../dom/modal-focus";

const press = (key: string, target: EventTarget, shiftKey = false) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      composed: true,
      key,
      shiftKey,
    })
  );

const setup = () => {
  document.body.innerHTML = `<button id="page">Page</button>`;
  const page = document.querySelector<HTMLButtonElement>("#page");
  const host = createHost({ css: "", id: "widget", kind: "chat" });
  host.view.innerHTML = `<div class="panel"><button>First</button><input><button>Last</button></div><button class="launcher">Open</button>`;
  const panel = host.view.querySelector<HTMLElement>(".panel");
  const launcher = host.view.querySelector<HTMLElement>(".launcher");
  const onEscape = vi.fn();
  if (!(page && panel && launcher)) {
    throw new Error("Fixture is incomplete");
  }
  return {
    focus: new ModalFocus(host.root, host.element, onEscape),
    host,
    launcher,
    onEscape,
    page,
    panel,
  };
};

beforeEach(() => {
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the host", () => {
  it("keeps keys typed in the widget away from the page", () => {
    const { host, panel } = setup();
    const heard = vi.fn();
    document.addEventListener("keydown", heard);

    press("k", panel);
    expect(heard).not.toHaveBeenCalled();

    press("k", document.body);
    expect(heard).toHaveBeenCalledOnce();
    document.removeEventListener("keydown", heard);
    expect(host.element.parentElement).toBe(document.body);
  });

  it("lives inside an element of the page when it is given one", () => {
    document.body.innerHTML = `<section id="here"><p>Loading</p></section>`;
    const target = document.querySelector<HTMLElement>("#here");
    const host = createHost({ css: "", id: "widget", kind: "chat", target });

    expect([...(target?.children ?? [])]).toEqual([host.element]);
    expect(host.element.dataset.floating).toBeUndefined();
  });
});

describe("the open panel", () => {
  it("holds the keyboard, and gives it back to the page", () => {
    const { focus, host, page, panel } = setup();
    page.focus();

    focus.attach(panel);
    const [first, last] = panel.querySelectorAll("button");
    expect(host.root.activeElement).toBe(first);
    expect(page.inert).toBe(true);

    press("Tab", first ?? panel, true);
    expect(host.root.activeElement).toBe(last);
    press("Tab", last ?? panel);
    expect(host.root.activeElement).toBe(first);

    focus.release();
    expect(page.inert).toBe(false);
    expect(document.activeElement).toBe(page);
  });

  it("goes back to the launcher it was opened with", () => {
    const { focus, host, launcher, panel } = setup();
    launcher.focus();

    focus.attach(panel);
    focus.release(launcher);

    expect(host.root.activeElement).toBe(launcher);
  });

  it("closes with Escape, but not while a word is being composed", () => {
    const { focus, onEscape, panel } = setup();
    focus.attach(panel);

    panel.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        composed: true,
        isComposing: true,
        key: "Escape",
      })
    );
    expect(onEscape).not.toHaveBeenCalled();
    press("Escape", panel);
    expect(onEscape).toHaveBeenCalledOnce();
  });
});

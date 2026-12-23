import { renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { singleKeysAtom } from "@/store/page-shortcuts";

describe("useKeyboardShortcuts", () => {
  it("calls handler when registered key is pressed", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ j: handler }, { enabled: true }));

    const event = new KeyboardEvent("keydown", { key: "j" });
    document.dispatchEvent(event);

    expect(handler).toHaveBeenCalledOnce();
  });

  it("does not call handler when a different key is pressed", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ j: handler }, { enabled: true }));

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k" }));
    expect(handler).not.toHaveBeenCalled();
  });

  it("does not fire when an input element is focused", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ j: handler }, { enabled: true }));

    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
    expect(handler).not.toHaveBeenCalled();

    document.body.removeChild(input);
  });

  it("does not fire when textarea is focused", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ j: handler }, { enabled: true }));

    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);
    textarea.focus();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
    expect(handler).not.toHaveBeenCalled();

    document.body.removeChild(textarea);
  });

  it("leaves letters to an open menu or dialog", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ e: handler }));
    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    const item = document.createElement("button");
    menu.append(item);
    document.body.append(menu);
    item.focus();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
    expect(handler).not.toHaveBeenCalled();

    menu.remove();
  });

  it("supports modifier keys via meta+ prefix", () => {
    const handler = vi.fn();
    renderHook(() =>
      useKeyboardShortcuts({ "meta+k": handler }, { enabled: true })
    );

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", metaKey: true })
    );
    expect(handler).toHaveBeenCalledOnce();
  });

  it("fires modifier shortcuts even when input is focused", () => {
    const handler = vi.fn();
    renderHook(() =>
      useKeyboardShortcuts({ "meta+k": handler }, { enabled: true })
    );

    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", metaKey: true })
    );
    expect(handler).toHaveBeenCalledOnce();

    document.body.removeChild(input);
  });

  it("does not fire when enabled is false", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ j: handler }, { enabled: false }));

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
    expect(handler).not.toHaveBeenCalled();
  });

  it("cleans up event listener on unmount", () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() =>
      useKeyboardShortcuts({ j: handler }, { enabled: true })
    );

    unmount();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
    expect(handler).not.toHaveBeenCalled();
  });

  it("takes Ctrl for the Cmd of other keyboards", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ "meta+enter": handler }));
    document.dispatchEvent(
      new KeyboardEvent("keydown", { ctrlKey: true, key: "Enter" })
    );
    expect(handler).toHaveBeenCalledOnce();
  });

  it("finds a symbol that needs Shift on this keyboard", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ "/": handler }));
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "/", shiftKey: true })
    );
    expect(handler).toHaveBeenCalledOnce();
  });

  it("does not act on the Escape that closed a menu", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcuts({ escape: handler }));
    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    document.body.append(menu);
    menu.addEventListener("keydown", () => menu.blur());
    menu.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, key: "Escape" })
    );
    expect(handler).not.toHaveBeenCalled();
    menu.remove();
  });

  it("keeps Escape and Ctrl keys when letters alone are turned off", () => {
    const letter = vi.fn();
    const other = vi.fn();
    const store = createStore();
    store.set(singleKeysAtom, false);
    renderHook(
      () =>
        useKeyboardShortcuts({
          "/": letter,
          escape: other,
          j: letter,
          "meta+enter": other,
        }),
      {
        wrapper: ({ children }) => createElement(Provider, { store }, children),
      }
    );
    for (const key of ["j", "/", "Escape"]) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key }));
    }
    document.dispatchEvent(
      new KeyboardEvent("keydown", { ctrlKey: true, key: "Enter" })
    );
    expect(letter).not.toHaveBeenCalled();
    expect(other).toHaveBeenCalledTimes(2);
    window.localStorage.clear();
  });
});

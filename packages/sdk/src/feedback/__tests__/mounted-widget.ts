import { act, fireEvent, within } from "@testing-library/react";

/** The widget draws itself in a shadow root, where `screen` does not look. */
export function shadow(): ShadowRoot {
  const host = document.querySelector("[data-reflet-widget]");
  if (!(host instanceof HTMLElement && host.shadowRoot)) {
    throw new Error("Widget did not mount a shadow root");
  }
  return host.shadowRoot;
}

/** Queries by role and by name, as in `screen`, inside the widget. */
export function widget() {
  const root = shadow().querySelector(".root");
  if (!(root instanceof HTMLElement)) {
    throw new Error("Widget root missing");
  }
  return within(root);
}

export function launcher(): HTMLButtonElement {
  const button = shadow().querySelector(".launcher");
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error("Launcher missing");
  }
  return button;
}

export function click(element: HTMLElement): void {
  act(() => {
    element.click();
  });
}

export function press(name: RegExp | string): void {
  click(widget().getByRole("button", { name }));
}

export function messageField(): HTMLTextAreaElement {
  const message = shadow().querySelector("textarea");
  if (!message) {
    throw new Error("Message field missing");
  }
  return message;
}

export function writeMessage(value: string): void {
  act(() => {
    fireEvent.change(messageField(), { target: { value } });
  });
}

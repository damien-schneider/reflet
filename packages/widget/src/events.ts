import type { Chat } from "./chat/chat";

interface ChatEvents {
  chat: Chat;
  onClose: () => void;
  onOpen: () => void;
  view: HTMLElement;
}

/** Grows with what is written, up to the limit in the styles. */
const fitToText = (field: HTMLTextAreaElement): void => {
  field.style.height = "auto";
  field.style.height = `${field.scrollHeight}px`;
};

const onSubmit = (chat: Chat, event: Event): void => {
  event.preventDefault();
  const { target } = event;
  if (!(target instanceof HTMLFormElement)) {
    return;
  }
  if (target.dataset.form === "email") {
    chat.saveEmail(target.querySelector("input")?.value ?? "");
    return;
  }
  chat.send();
  const field = target.querySelector("textarea");
  if (field) {
    field.value = chat.state.draft;
    fitToText(field);
    field.focus();
  }
};

const onChange = (chat: Chat, { target }: Event): void => {
  if (target instanceof HTMLInputElement && target.type === "file") {
    chat.attach(target.files ?? []);
    // The same file can be picked again after it was removed.
    target.value = "";
  }
};

const runAction = (
  { chat, onClose, onOpen }: ChatEvents,
  { action, id = "" }: DOMStringMap
): void => {
  const actions: Record<string, () => void> = {
    "change-email": () => chat.changeEmail(),
    close: onClose,
    detach: () => chat.detach(Number(id)),
    open: onOpen,
    resend: () => chat.resend(id),
    retry: () => {
      chat.refresh();
    },
  };
  if (action) {
    actions[action]?.();
  }
};

const listenToKeys = ({ onClose, view }: ChatEvents): void => {
  view.addEventListener("keydown", (event) => {
    if (event.isComposing) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (
      event.key === "Enter" &&
      !event.shiftKey &&
      event.target instanceof HTMLTextAreaElement
    ) {
      event.preventDefault();
      event.target.form?.requestSubmit();
    }
  });
};

/** One set of listeners for the life of the chat; drawing again never adds one. */
export const listen = (events: ChatEvents): void => {
  const { chat, view } = events;
  view.addEventListener("click", (event) => {
    const control =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-action]")
        : null;
    if (control) {
      runAction(events, control.dataset);
    }
  });
  view.addEventListener("input", ({ target }) => {
    if (target instanceof HTMLTextAreaElement) {
      chat.write(target.value);
      fitToText(target);
    }
  });
  view.addEventListener("change", (event) => onChange(chat, event));
  view.addEventListener("submit", (event) => onSubmit(chat, event));
  view.addEventListener("paste", ({ clipboardData }) => {
    if (clipboardData && clipboardData.files.length > 0) {
      chat.attach(clipboardData.files);
    }
  });
  listenToKeys(events);
};

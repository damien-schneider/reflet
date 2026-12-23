import { fitToText } from "@reflet/widget-core/text/field-height";
import type { Board } from "./board/board";

export interface PanelEvents {
  board: Board;
  /** Actions that are not about the board: open, close, sign in. */
  onAction: (action: string) => void;
  view: HTMLElement;
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isField = (target: EventTarget | null): target is Field =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement;

const picturesOf = (data: DataTransfer | null): File[] =>
  [...(data?.files ?? [])].filter((file) => file.type.startsWith("image/"));

const onInput = (board: Board, event: Event): void => {
  const { target } = event;
  if (!isField(target)) {
    return;
  }
  const { field } = target.dataset;
  if (field === "title" || field === "details") {
    board.composer.write(field, target.value);
  } else if (field === "search") {
    board.ideas.search(target.value);
  } else if (field === "comment") {
    board.reader.write(target.value);
  }
};

const onChange = (board: Board, event: Event): void => {
  const { target } = event;
  if (target instanceof HTMLSelectElement) {
    board.ideas.sort(target.value);
  } else if (target instanceof HTMLInputElement && target.type === "file") {
    board.composer.attach(target.files ?? []);
    // The same file can be picked again after it was removed.
    target.value = "";
  }
};

const postComment = async (
  board: Board,
  form: HTMLFormElement
): Promise<void> => {
  const field = form.querySelector("textarea");
  if (field && (await board.reader.comment())) {
    field.value = "";
    fitToText(form);
  }
};

const onSubmit = (board: Board, event: SubmitEvent | Event): void => {
  event.preventDefault();
  const { target } = event;
  if (!(target instanceof HTMLFormElement)) {
    return;
  }
  if (target.dataset.form === "comment") {
    postComment(board, target);
  } else {
    board.composer.send();
  }
};

const onKeyDown = (event: KeyboardEvent): void => {
  const { target } = event;
  const isSend = event.key === "Enter" && (event.metaKey || event.ctrlKey);
  if (isSend && target instanceof HTMLTextAreaElement) {
    event.preventDefault();
    target.form?.requestSubmit();
  }
};

/** One set of listeners for the life of the widget; drawing again never adds one. */
export const listen = ({ board, onAction, view }: PanelEvents): void => {
  view.addEventListener("click", (event) => {
    const control =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-action]")
        : null;
    const { action, id = "" } = control?.dataset ?? {};
    if (action && !board.run(action, id)) {
      onAction(action);
    }
  });
  view.addEventListener("input", (event) => onInput(board, event));
  view.addEventListener("change", (event) => onChange(board, event));
  view.addEventListener("submit", (event) => onSubmit(board, event));
  view.addEventListener("keydown", onKeyDown);
  view.addEventListener("paste", (event) => {
    const { options, state } = board.store;
    const files = picturesOf(event.clipboardData);
    if (
      files.length > 0 &&
      state.view === "create" &&
      options.allowScreenshots
    ) {
      event.preventDefault();
      board.composer.attach(files);
    }
  });
};

const WHILE_OPEN = {
  "aria-autocomplete": "list",
  "aria-expanded": "true",
  "aria-haspopup": "listbox",
  role: "combobox",
} as const;

/**
 * The focus stays in the text while a menu is open beside it, so the text is
 * what tells a screen reader which list is open and which option is chosen.
 * Without an option it is only a text again.
 */
export const pointAtOption = (text: Element, option: Element | null): void => {
  const list = option?.closest('[role="listbox"]');
  if (!(option && list)) {
    for (const name of Object.keys(WHILE_OPEN)) {
      text.removeAttribute(name);
    }
    text.removeAttribute("aria-activedescendant");
    text.removeAttribute("aria-controls");
    text.setAttribute("role", "textbox");
    return;
  }
  for (const [name, value] of Object.entries(WHILE_OPEN)) {
    text.setAttribute(name, value);
  }
  text.setAttribute("aria-activedescendant", option.id);
  text.setAttribute("aria-controls", list.id);
};

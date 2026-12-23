/** HTML that is safe to insert. Only `html` and `trusted` make one. */
export class Markup {
  readonly value: string;

  constructor(value: string) {
    this.value = value;
  }

  toString(): string {
    return this.value;
  }
}

/** `false`, `null` and `undefined` print nothing, so a condition can stay inline. */
type Printable = Markup | string | number | false | null | undefined;

const SPECIAL_CHARACTERS = /[&<>"']/g;
const ENTITIES: Record<string, string> = {
  "'": "&#39;",
  '"': "&quot;",
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

export const escapeHtml = (text: string): string =>
  text.replace(SPECIAL_CHARACTERS, (char) => ENTITIES[char] ?? char);

const print = (value: Printable | readonly Printable[]): string => {
  if (value instanceof Markup) {
    return value.value;
  }
  if (typeof value === "string") {
    return escapeHtml(value);
  }
  if (typeof value === "number") {
    return String(value);
  }
  return value ? value.map(print).join("") : "";
};

/**
 * Builds markup from a template. What people wrote is escaped without anybody
 * having to remember it; only markup goes in as is.
 */
export const html = (
  parts: TemplateStringsArray,
  ...values: (Printable | readonly Printable[])[]
): Markup =>
  new Markup(
    parts.reduce(
      (text, part, index) => text + print(values[index - 1]) + part,
      ""
    )
  );

/** For markup we ship: icons and constants. Never for something a person typed. */
export const trusted = (markup: string): Markup => new Markup(markup);

export const NOTHING = new Markup("");

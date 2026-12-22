import type { Markup } from "./markup";

const keyOf = (node: Node): string | null =>
  node instanceof Element ? (node.getAttribute("data-key") ?? node.id) : null;

const isSameNode = (current: Node, next: Node): boolean =>
  current.nodeType === next.nodeType &&
  current.nodeName === next.nodeName &&
  keyOf(current) === keyOf(next);

const patchAttributes = (current: Element, next: Element): void => {
  for (const name of current.getAttributeNames()) {
    if (!next.hasAttribute(name)) {
      current.removeAttribute(name);
    }
  }
  for (const name of next.getAttributeNames()) {
    const value = next.getAttribute(name) ?? "";
    if (current.getAttribute(name) !== value) {
      current.setAttribute(name, value);
    }
  }
};

const patchNode = (current: Node, next: Node): void => {
  if (current instanceof Element && next instanceof Element) {
    patchAttributes(current, next);
    patchChildren(current, next);
  } else if (current.nodeValue !== next.nodeValue) {
    current.nodeValue = next.nodeValue;
  }
};

const patchChildren = (parent: ParentNode & Node, next: Node): void => {
  let current = parent.firstChild;
  for (const wanted of [...next.childNodes]) {
    if (current && isSameNode(current, wanted)) {
      patchNode(current, wanted);
      current = current.nextSibling;
    } else {
      const replaced = current;
      parent.insertBefore(wanted, replaced);
      if (replaced) {
        current = replaced.nextSibling;
        replaced.remove();
      }
    }
  }
  while (current) {
    const extra = current;
    current = current.nextSibling;
    extra.remove();
  }
};

/**
 * Makes `target` show `markup` by changing only what differs. An element that
 * stays keeps its focus, its caret, its scroll position and what was typed in
 * it, and does not play its entrance again.
 */
export const patch = (target: Element, markup: Markup): void => {
  const template = document.createElement("template");
  template.innerHTML = markup.value;
  patchChildren(target, template.content);
};

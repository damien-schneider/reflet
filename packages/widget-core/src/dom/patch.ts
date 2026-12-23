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

/** The first node like `wanted`, from `start` on. */
const findSame = (start: ChildNode | null, wanted: Node): ChildNode | null => {
  let node = start;
  while (node && !isSameNode(node, wanted)) {
    node = node.nextSibling;
  }
  return node;
};

const isWanted = (current: ChildNode | null, wantedNodes: Node[]): boolean =>
  wantedNodes.some((wanted) => current && isSameNode(current, wanted));

const removeBetween = (start: ChildNode | null, end: Node | null): void => {
  let node = start;
  while (node && node !== end) {
    const gone = node;
    node = node.nextSibling;
    gone.remove();
  }
};

/**
 * A row that comes or goes moves nobody else: rebuilding what follows it would
 * take the focus from the field somebody is typing in.
 */
const patchChildren = (parent: ParentNode & Node, next: Node): void => {
  const wantedNodes = [...next.childNodes];
  let current = parent.firstChild;
  for (const [index, wanted] of wantedNodes.entries()) {
    const same = findSame(current, wanted);
    const isNewRow =
      current !== same && isWanted(current, wantedNodes.slice(index + 1));
    if (same && !isNewRow) {
      removeBetween(current, same);
      patchNode(same, wanted);
      current = same.nextSibling;
    } else {
      parent.insertBefore(wanted, current);
    }
  }
  removeBetween(current, null);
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

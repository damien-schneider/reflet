import type { Markup } from "./markup";

/** What has the focus, and what stands for it in the new markup. */
interface Focus {
  next: Element | null;
  now: Element | null;
}

const focusOf = (target: Element, content: DocumentFragment): Focus => {
  const root = target.getRootNode();
  const active =
    "activeElement" in root && root.activeElement instanceof Element
      ? root.activeElement
      : null;
  const next = active && content.getElementById(active.id);
  return { next, now: next && active };
};

const keyOf = (node: Node): string | null =>
  node instanceof Element ? (node.getAttribute("data-key") ?? node.id) : null;

/** What holds the focus is only the same as what will hold it. */
const isSameNode = (current: Node, next: Node, focus: Focus): boolean =>
  current.nodeName === next.nodeName &&
  keyOf(current) === keyOf(next) &&
  current.contains(focus.now) === next.contains(focus.next);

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

const patchNode = (current: Node, next: Node, focus: Focus): void => {
  if (current instanceof Element && next instanceof Element) {
    patchAttributes(current, next);
    patchChildren(current, next, focus);
  } else if (current.nodeValue !== next.nodeValue) {
    current.nodeValue = next.nodeValue;
  }
};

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
const patchChildren = (
  parent: ParentNode & Node,
  next: Node,
  focus: Focus
): void => {
  const wantedNodes = [...next.childNodes];
  let current = parent.firstChild;
  for (const [index, wanted] of wantedNodes.entries()) {
    const start = current;
    let same = start;
    while (same && !isSameNode(same, wanted, focus)) {
      same = same.nextSibling;
    }
    // What has the focus never moves: the others move around it.
    const isNewRow =
      start !== same &&
      !same?.contains(focus.now) &&
      wantedNodes
        .slice(index + 1)
        .some((later) => start && isSameNode(start, later, focus));
    if (same && !isNewRow) {
      removeBetween(current, same);
      patchNode(same, wanted, focus);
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
  patchChildren(target, template.content, focusOf(target, template.content));
};

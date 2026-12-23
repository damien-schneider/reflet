/** Everything that starts its own line. */
const BLOCKS = "h1,h2,h3,h4,p,ul,ol,pre,table,div,section,header,figure";
const SKIPPED = "[data-copy=skip],[aria-hidden=true],[hidden],button,svg";
const SPACES = /\s+/g;

const isElement = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

function linkText(link: Element, text: string): string {
  const href = link.getAttribute("href") ?? "";
  if (text === "" || href === "" || href.startsWith("#")) {
    return text;
  }
  return `[${text}](${new URL(href, document.baseURI).href})`;
}

/** The words of a line, with links and code kept. */
function inline(node: Node): string {
  if (!isElement(node)) {
    return node.textContent ?? "";
  }
  if (node.matches(SKIPPED)) {
    return "";
  }
  const text = [...node.childNodes].map(inline).join("");
  if (node.tagName === "CODE") {
    return `\`${text}\``;
  }
  if (node.tagName === "A") {
    return linkText(node, text);
  }
  return text;
}

const line = (node: Node): string => inline(node).replace(SPACES, " ").trim();

function codeBlock(pre: Element): string {
  const language = pre.getAttribute("data-language") ?? "";
  return `\`\`\`${language}\n${(pre.textContent ?? "").trim()}\n\`\`\``;
}

function list(element: Element): string {
  const isOrdered = element.tagName === "OL";
  return [...element.children]
    .map((item, index) => `${isOrdered ? `${index + 1}.` : "-"} ${line(item)}`)
    .join("\n");
}

const tableRow = (row: Element): string =>
  `| ${[...row.children].map((cell) => line(cell).replaceAll("|", "\\|")).join(" | ")} |`;

function table(element: Element): string {
  const [head, ...body] = [...element.querySelectorAll("tr")];
  if (!head) {
    return "";
  }
  const divider = `|${" --- |".repeat(head.children.length)}`;
  return [tableRow(head), divider, ...body.map(tableRow)].join("\n");
}

const HEADINGS: Record<string, string> = {
  H1: "# ",
  H2: "## ",
  H3: "### ",
  H4: "#### ",
};

function blocks(element: Element): string[] {
  if (element.matches(SKIPPED)) {
    return [];
  }
  const heading = HEADINGS[element.tagName];
  if (heading) {
    return [`${heading}${line(element)}`];
  }
  if (element.tagName === "PRE") {
    return [codeBlock(element)];
  }
  if (element.tagName === "UL" || element.tagName === "OL") {
    return [list(element)];
  }
  if (element.tagName === "TABLE") {
    return [table(element)];
  }
  return element.querySelector(BLOCKS)
    ? [...element.children].flatMap(blocks)
    : [line(element)];
}

/** An article as Markdown: what a coding agent needs, and where it is from. */
export function pageMarkdown(article: Element, url: string): string {
  const text = blocks(article).filter((block) => block !== "");
  return [...text, `Source: ${url}`].join("\n\n");
}

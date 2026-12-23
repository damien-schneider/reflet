import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Rule } from "postcss";
import { parse } from "postcss";
import type { Node, Selector } from "postcss-selector-parser";
import selectorParser from "postcss-selector-parser";
import {
  CONTROL_UI,
  readAppSources,
  readReachableModules,
} from "./reachable-modules.ts";

const NOTE = `/* Written by scripts/control-ui/write-style-imports.ts: the Control UI styles
   that the components we import can wear. Run it after importing a new one. */
`;

const STYLE_IMPORT = /@import "\.\/([^"]+)"/g;
/** Says which component an element belongs to. */
const FAMILY_ATTRIBUTE = /^data-control-(?:family|ui)$/;
const FAMILY_IN_CODE = /data-control-(?:family|ui)"?[:=]\s*"([\w-]+)"/g;

/** What the app can render, for a selector to match against. */
interface Wearers {
  code: string;
  families: Set<string>;
}

const readStyle = (file: string): string =>
  readFileSync(join(CONTROL_UI, "styles", file), "utf8");

const canMatchNode = (node: Node, wearers: Wearers): boolean => {
  if (node.type === "attribute") {
    return (
      wearers.code.includes(node.attribute) &&
      (!FAMILY_ATTRIBUTE.test(node.attribute) ||
        wearers.families.has(node.value ?? ""))
    );
  }
  if (
    node.type === "pseudo" &&
    node.value !== ":not" &&
    node.nodes.length > 0
  ) {
    return node.nodes.some((selector) => canMatch(selector, wearers));
  }
  return true;
};

const canMatch = (selector: Selector, wearers: Wearers): boolean =>
  selector.nodes.every((node) => canMatchNode(node, wearers));

const isWearable = (rule: Rule, wearers: Wearers): boolean =>
  selectorParser()
    .astSync(rule.selector)
    .nodes.some((selector) => canMatch(selector, wearers));

const isKeyframe = ({ parent }: Rule): boolean =>
  parent?.type === "atrule" && "name" in parent && parent.name === "keyframes";

const isNeeded = (file: string, wearers: Wearers): boolean => {
  const rules: Rule[] = [];
  parse(readStyle(file)).walkRules((rule) => {
    if (!isKeyframe(rule)) {
      rules.push(rule);
    }
  });
  return rules.length === 0 || rules.some((rule) => isWearable(rule, wearers));
};

/** The imports, in Control UI's own order. */
export function controlUiStyleImports(): string {
  const appSources = readAppSources();
  const code = [...readReachableModules(appSources), ...appSources].join("\n");
  const wearers = {
    code,
    families: new Set(
      Array.from(code.matchAll(FAMILY_IN_CODE), ([, family = ""]) => family)
    ),
  };
  const imports = Array.from(
    readStyle("index.css").matchAll(STYLE_IMPORT),
    ([, file = ""]) => file
  )
    .filter((file) => isNeeded(file, wearers))
    .map((file) => `@import "@ctrl-ui/react/styles/${file}";\n`);
  return `${NOTE}${imports.join("")}`;
}

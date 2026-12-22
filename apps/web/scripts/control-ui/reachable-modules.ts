import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const WEB = resolve(import.meta.dirname, "../..");
export const CONTROL_UI = join(WEB, "node_modules/@ctrl-ui/react/dist");

const CODE_FILE = /\.(?:mdx|tsx?)$/;
const CONTROL_UI_IMPORT = /"@ctrl-ui\/react\/([\w/-]+)"/g;
const RELATIVE_IMPORT = /(?:from|import)\s*\(?"(\.{1,2}\/[^"]+)"/g;

const firstGroups = (source: string, pattern: RegExp): string[] =>
  Array.from(source.matchAll(pattern), (match) => match[1] ?? "");

export const readAppSources = (): string[] =>
  ["app", "src"]
    .flatMap((folder) =>
      readdirSync(join(WEB, folder), {
        recursive: true,
        withFileTypes: true,
      })
    )
    .filter((entry) => entry.isFile() && CODE_FILE.test(entry.name))
    .map((entry) => readFileSync(join(entry.parentPath, entry.name), "utf8"));

/** The code of every Control UI module the app imports, however indirectly. */
export function readReachableModules(appSources: string[]): string[] {
  const queue = appSources
    .flatMap((source) => firstGroups(source, CONTROL_UI_IMPORT))
    .map((name) => join(CONTROL_UI, `${name}.js`));
  const codeByPath = new Map<string, string>();

  for (const path of queue) {
    if (codeByPath.has(path) || !existsSync(path)) {
      continue;
    }
    const code = readFileSync(path, "utf8");
    codeByPath.set(path, code);
    queue.push(
      ...firstGroups(code, RELATIVE_IMPORT).map((name) =>
        join(dirname(path), name)
      )
    );
  }
  return [...codeByPath.values()];
}

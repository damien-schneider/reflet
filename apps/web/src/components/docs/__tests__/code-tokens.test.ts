import { describe, expect, it } from "vitest";
import type { CodeLanguage } from "@/components/docs/code/code-tokens";
import { tokenize } from "@/components/docs/code/code-tokens";

const partsOf = (code: string, language: CodeLanguage, kind: string) =>
  tokenize(code, language)
    .filter((token) => token.kind === kind)
    .map(({ text }) => text);

describe("tokenize", () => {
  it("keeps every character, whatever the language", () => {
    const code = "const a = `x\ny`; // don't\n<b c=\"d\">it's # 1</b>\n";
    const languages: readonly CodeLanguage[] = [
      "bash",
      "css",
      "html",
      "json",
      "text",
      "tsx",
    ];
    for (const language of languages) {
      expect(
        tokenize(code, language)
          .map(({ text }) => text)
          .join("")
      ).toBe(code);
    }
  });

  it("tells keywords, strings and comments of TypeScript apart", () => {
    const code = 'import { a } from "b"; // import "c"';
    expect(partsOf(code, "ts", "keyword")).toEqual(["import", "from"]);
    expect(partsOf(code, "ts", "string")).toEqual(['"b"']);
    expect(partsOf(code, "ts", "comment")).toEqual(['// import "c"']);
  });

  it("does not take an address for a comment", () => {
    expect(partsOf('open("https://reflet.app");', "ts", "comment")).toEqual([]);
  });

  it("reads comments of a shell, and leaves an anchor alone", () => {
    const code = "# Look first\nnpx reflet-cli init\nopen docs#setup";
    expect(partsOf(code, "bash", "comment")).toEqual(["# Look first"]);
    expect(partsOf(code, "bash", "keyword")).toEqual(["npx"]);
  });
});

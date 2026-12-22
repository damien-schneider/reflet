import { generateSetupPrompt } from "reflet-cli/prompt";
import { describe, expect, it } from "vitest";
import {
  appSample,
  serverSample,
} from "@/features/homepage/components/developers/code-samples";
import { highlightLine } from "@/features/homepage/components/developers/highlight-code";

describe("code samples", () => {
  it("use the same package, script and names as the setup prompt", () => {
    const prompt = generateSetupPrompt();
    for (const part of [
      'import { RefletFeedback } from "reflet-sdk/feedback";',
      'import { signUser } from "reflet-sdk/server";',
      "https://www.reflet.app/widget/reflet-feedback.v1.js",
      "userToken={token}",
      "window.Reflet = {",
    ]) {
      expect(prompt).toContain(part);
    }
    expect(appSample("react", "signed")).toContain("userToken={token}");
    expect(appSample("script", "named")).toContain("window.Reflet = {");
  });

  it("asks nothing of the server until users are signed", () => {
    expect(serverSample("nobody")).toBeNull();
    expect(serverSample("named")).toBeNull();
    expect(serverSample("signed")).toContain("REFLET_SECRET_KEY");
  });

  it("only shows an identity when there is one", () => {
    expect(appSample("react", "nobody")).not.toContain("user");
    expect(appSample("script", "nobody")).not.toContain("user");
  });
});

describe("highlightLine", () => {
  it("colours keywords, strings and comments and keeps every character", () => {
    const line = 'import { signUser } from "reflet-sdk/server"; // here';
    const spans = highlightLine(line);
    expect(spans.map(({ text }) => text).join("")).toBe(line);
    expect(spans.filter(({ ink }) => ink === "keyword")).toHaveLength(2);
    expect(spans.find(({ ink }) => ink === "string")?.text).toBe(
      '"reflet-sdk/server"'
    );
    expect(spans.at(-1)).toMatchObject({ ink: "comment", text: "// here" });
  });

  it("does not take a URL for a comment", () => {
    const spans = highlightLine('src="https://www.reflet.app/a.js"');
    expect(spans.some(({ ink }) => ink === "comment")).toBe(false);
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { pageMarkdown } from "@/components/docs/page/page-markdown";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";

const SAMPLE =
  "Render `RefletFeedback` **once**, or read [the `track` guide](/docs/sdk).";

describe("prose of the docs", () => {
  it("turns code, strong words and links into elements", () => {
    render(<DocsText>{SAMPLE}</DocsText>);

    expect(screen.getByText("RefletFeedback").tagName).toBe("CODE");
    expect(screen.getByText("once").tagName).toBe("STRONG");
    expect(
      screen.getByRole("link", { name: "the track guide" })
    ).toHaveAttribute("href", "/docs/sdk");
  });

  it("opens other sites in a new tab", () => {
    render(<DocsText>[GitHub](https://github.com/x)</DocsText>);

    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "target",
      "_blank"
    );
  });

  it("copies a page as Markdown an agent can follow", () => {
    const { container } = render(
      <article>
        <h1>Title</h1>
        <DocsText>{SAMPLE}</DocsText>
        <DocsList items={["First", "Then `init`"]} ordered />
        <button type="button">Copy</button>
        <pre data-language="ts">{"const a = 1;\n"}</pre>
      </article>
    );

    expect(pageMarkdown(container, "https://reflet.app/docs/x")).toBe(
      [
        "# Title",
        `Render \`RefletFeedback\` once, or read [the \`track\` guide](${document.baseURI}docs/sdk).`,
        "1. First\n2. Then `init`",
        "```ts\nconst a = 1;\n```",
        "Source: https://reflet.app/docs/x",
      ].join("\n\n")
    );
  });
});

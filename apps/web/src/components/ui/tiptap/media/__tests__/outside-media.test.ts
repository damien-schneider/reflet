import { env } from "@reflet/env/web";
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createExtensions } from "@/components/ui/tiptap/editor-extensions";
import { markdownOf } from "@/components/ui/tiptap/editor-markdown";

const OUTSIDE = "https://tracker.example.com";
const OURS = new URL("/api/storage/abc", env.NEXT_PUBLIC_CONVEX_URL).href;

const editors: Editor[] = [];

const open = (content: string, holdsOutsideMedia: boolean) => {
  const editor = new Editor({
    content,
    extensions: createExtensions({
      holdsOutsideMedia,
      onImageUpload: vi.fn(),
      onVideoUpload: vi.fn(),
      placeholder: "",
    }),
  });
  editors.push(editor);
  return editor;
};

const addressesIn = (editor: Editor): string[] =>
  [...editor.view.dom.querySelectorAll("[src]")].map(
    (element) => element.getAttribute("src") ?? ""
  );

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const TEXT = `<img src="${OUTSIDE}/a.png" alt="A chart"><video src="${OUTSIDE}/b.mp4"></video><img src="${OURS}" alt="Ours">`;

describe("the pictures and videos of a text while it is edited", () => {
  it("asks no other server for them when an outsider wrote it", () => {
    const editor = open(TEXT, true);
    expect(addressesIn(editor)).toEqual([OURS]);
    expect(editor.view.dom.textContent).toContain(
      "A chart (tracker.example.com)"
    );
    expect(editor.view.dom.textContent).toContain(
      "Video (tracker.example.com)"
    );
  });

  it("keeps them in the text", () => {
    const markdown = markdownOf(open(TEXT, true).storage);
    expect(markdown).toContain(`${OUTSIDE}/a.png`);
    expect(markdown).toContain(`${OUTSIDE}/b.mp4`);
  });

  it("shows them in the team's own words", () => {
    expect(addressesIn(open(TEXT, false))).toEqual([
      `${OUTSIDE}/a.png`,
      `${OUTSIDE}/b.mp4`,
      OURS,
    ]);
  });
});

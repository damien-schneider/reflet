import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createExtensions } from "@/components/ui/tiptap/editor-extensions";
import { parseBlocks } from "@/components/written/blocks";

const VIDEO_URL = "https://files.example.com/storage/clip.mp4?token=a&b=1";

const editors: Editor[] = [];

const WRITABLE_EXTENSIONS = createExtensions({
  onImageUpload: vi.fn(),
  onVideoUpload: vi.fn(),
  placeholder: "",
});

const createEditor = (content = "") => {
  const editor = new Editor({ content, extensions: WRITABLE_EXTENSIONS });
  editors.push(editor);
  return editor;
};

const readMarkdown = (editor: Editor): string => {
  const { storage } = editor;
  if (!("markdown" in storage)) {
    throw new Error("Markdown storage missing");
  }
  const { markdown } = storage;
  if (
    typeof markdown !== "object" ||
    markdown === null ||
    !("getMarkdown" in markdown) ||
    typeof markdown.getMarkdown !== "function"
  ) {
    throw new Error("getMarkdown missing");
  }
  return String(markdown.getMarkdown());
};

const findVideoSources = (editor: Editor): string[] => {
  const sources: string[] = [];
  editor.state.doc.descendants((node) => {
    if (node.type.name === "video") {
      sources.push(String(node.attrs.src));
    }
  });
  return sources;
};

const insertUploadedVideo = (editor: Editor, src: string) =>
  editor.chain().focus().insertContent({ attrs: { src }, type: "video" }).run();

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

describe("video node", () => {
  it("keeps an uploaded video through insert, markdown save, and reload", () => {
    const editor = createEditor();
    insertUploadedVideo(editor, VIDEO_URL);

    expect(findVideoSources(editor)).toEqual([VIDEO_URL]);
    const video = editor.view.dom.querySelector("video.tiptap-video");
    expect(video?.getAttribute("src")).toBe(VIDEO_URL);
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.getAttribute("preload")).toBe("metadata");

    const markdown = readMarkdown(editor);
    expect(markdown).toContain("<video src=");

    const reloaded = createEditor(markdown);
    expect(findVideoSources(reloaded)).toEqual([VIDEO_URL]);
    expect(readMarkdown(reloaded)).toBe(markdown);
  });

  it("keeps surrounding paragraphs intact around a saved video", () => {
    const editor = createEditor("Before\n\nAfter");
    editor.commands.setTextSelection("Before".length + 1);
    insertUploadedVideo(editor, VIDEO_URL);

    const reloaded = createEditor(readMarkdown(editor));
    expect(reloaded.state.doc.children.map((node) => node.type.name)).toEqual([
      "paragraph",
      "video",
      "paragraph",
    ]);
    expect(reloaded.getText()).toContain("Before");
    expect(reloaded.getText()).toContain("After");
    expect(findVideoSources(reloaded)).toEqual([VIDEO_URL]);
  });

  it("is a video for whoever reads the text", () => {
    const editor = createEditor("Look:");
    editor.commands.setTextSelection("Look:".length + 1);
    insertUploadedVideo(editor, VIDEO_URL);

    expect(parseBlocks(readMarkdown(editor))).toContainEqual({
      kind: "video",
      src: VIDEO_URL,
    });
  });

  it.each(["http://files.example.com/clip.mp4", "javascript:alert(1)"])(
    "never turns a non-https video source %s into a video",
    (src) => {
      const markdown = `<video src="${src}" controls class="tiptap-video" preload="metadata"></video>`;

      expect(findVideoSources(createEditor(markdown))).toEqual([]);
      expect(parseBlocks(markdown)).not.toContainEqual(
        expect.objectContaining({ kind: "video" })
      );
    }
  );
});

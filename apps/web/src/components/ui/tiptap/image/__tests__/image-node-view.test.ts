import { fireEvent } from "@testing-library/react";
import { Editor } from "@tiptap/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createExtensions } from "@/components/ui/tiptap/editor-extensions";
import { markdownOf } from "@/components/ui/tiptap/editor-markdown";

const editors: Editor[] = [];

const open = (content: string, editable = true) => {
  const editor = new Editor({
    content,
    editable,
    extensions: createExtensions({
      onImageUpload: vi.fn(),
      onVideoUpload: vi.fn(),
      placeholder: "",
    }),
  });
  editors.push(editor);
  return editor;
};

const partOf = <Part extends Element>(
  editor: Editor,
  selector: string,
  index = 0
): Part => {
  const part = editor.view.dom.querySelectorAll<Part>(selector)[index];
  if (!part) {
    throw new Error(`No ${selector} in the editor`);
  }
  return part;
};

const imageOf = (editor: Editor, index = 0) =>
  partOf<HTMLImageElement>(editor, ".tiptap-image", index);

const IMAGE = '<img src="https://example.com/a.png" alt="A chart" width="200">';

beforeEach(() => {
  // jsdom has no layout: a picture is as wide as its style says, and half as high.
  const widthOf = (element: HTMLElement) =>
    Number.parseInt(element.style.width, 10) || 0;
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function width(this: HTMLElement) {
      return widthOf(this);
    }
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function height(this: HTMLElement) {
      return widthOf(this) / 2;
    }
  );
  // Neither does it capture a pointer.
  Object.assign(HTMLElement.prototype, { setPointerCapture: vi.fn() });
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const drag = (handle: Element, by: { x?: number; y?: number }) => {
  fireEvent.pointerDown(handle, { clientX: 100, clientY: 100 });
  fireEvent.pointerMove(handle, {
    clientX: 100 + (by.x ?? 0),
    clientY: 100 + (by.y ?? 0),
  });
};
const letGo = (handle: Element) => fireEvent.lostPointerCapture(handle);

describe("an image in the editor", () => {
  it("shows the picture, its text and its width", () => {
    const image = imageOf(open(IMAGE));
    expect(image.getAttribute("src")).toBe("https://example.com/a.png");
    expect(image.alt).toBe("A chart");
    expect(image.style.width).toBe("200px");
  });

  it("can only be resized by somebody who may write", () => {
    const handles = ".tiptap-resize-handle";
    expect(open(IMAGE).view.dom.querySelectorAll(handles)).toHaveLength(4);
    expect(open(IMAGE, false).view.dom.querySelectorAll(handles)).toHaveLength(
      0
    );
  });

  it("says so when the picture does not load, until it gets another one", () => {
    const editor = open(IMAGE);
    const image = imageOf(editor);
    const note = partOf<HTMLElement>(editor, ".tiptap-image-error");
    fireEvent.error(image);
    expect(image.style.display).toBe("none");
    expect(note.style.display).toBe("flex");

    editor.commands.setNodeSelection(0);
    editor.commands.updateAttributes("image", { alt: "Still broken" });
    expect(note.style.display).toBe("flex");

    editor.commands.updateAttributes("image", {
      src: "https://example.com/b.png",
    });
    expect(image.style.display).toBe("block");
    expect(note.style.display).toBe("none");
  });
});

describe("dragging a corner", () => {
  it("follows the pointer and saves the width at the end", () => {
    const editor = open(IMAGE);
    const corner = partOf(editor, ".bottom-right");
    drag(corner, { x: 50 });
    expect(imageOf(editor).style.width).toBe("250px");
    letGo(corner);
    expect(editor.getJSON().content?.[0]?.attrs?.width).toBe(250);
  });

  it("keeps the proportions when it is pulled down", () => {
    const editor = open(IMAGE);
    drag(partOf(editor, ".bottom-right"), { y: 40 });
    expect(imageOf(editor).style.width).toBe("280px");
  });

  it("does not let the image disappear", () => {
    const editor = open(IMAGE);
    drag(partOf(editor, ".bottom-left"), { x: 400 });
    expect(imageOf(editor).style.width).toBe("50px");
  });

  it("resizes the image it belongs to, not the selected one", () => {
    const editor = open(`${IMAGE}${IMAGE}`);
    editor.commands.setNodeSelection(0);
    const corner = partOf(editor, ".bottom-right", 1);
    drag(corner, { x: 50 });
    letGo(corner);
    const widths = editor.getJSON().content?.map(({ attrs }) => attrs?.width);
    expect(widths?.slice(0, 2).map(Number)).toEqual([200, 250]);
  });

  it("changes nothing when it is only pressed", () => {
    const editor = open(IMAGE);
    const onUpdate = vi.fn();
    editor.on("update", onUpdate);
    const corner = partOf(editor, ".bottom-right");
    fireEvent.pointerDown(corner, { clientX: 100, clientY: 100 });
    letGo(corner);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("stays apart from the text that follows it", () => {
    const saved = markdownOf(open(`${IMAGE}<p>After</p>`).storage);
    expect(saved).toBe(
      "![A chart](https://example.com/a.png#width=200)\n\nAfter"
    );
  });

  it("keeps the width and the side in the saved text", () => {
    const editor = open(IMAGE);
    editor.commands.setNodeSelection(0);
    editor.commands.updateAttributes("image", { align: "left", width: 250 });
    const saved = markdownOf(editor.storage);
    const reopened = open(saved);
    expect(reopened.getJSON().content?.[0]?.attrs).toMatchObject({
      align: "left",
      width: 250,
    });
  });
});

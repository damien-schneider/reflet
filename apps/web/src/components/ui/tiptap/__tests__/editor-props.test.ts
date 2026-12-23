import { createEvent, fireEvent } from "@testing-library/react";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEditorProps } from "@/components/ui/tiptap/editor-props";

const editors: Editor[] = [];
const uploadMedia = vi.fn();

const page = (onSubmit?: () => void) => {
  const editor = new Editor({
    content: "<p>Intro</p>",
    editorProps: createEditorProps({
      label: "Text",
      minimal: false,
      onSubmit,
      uploadMedia,
    }),
    extensions: [StarterKit],
  });
  editors.push(editor);
  // jsdom has no layout, and a drop asks where it lands.
  vi.spyOn(editor.view, "posAtCoords").mockReturnValue({
    affinity: 1,
    inside: 0,
    pos: 1,
  });
  return editor.view;
};

afterEach(() => {
  uploadMedia.mockClear();
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const fileOf = (type: string) => new File([""], "file", { type });

/** Says whether the page kept the browser from pasting it. */
const paste = (types: string[]): boolean => {
  const { dom } = page();
  const event = createEvent.paste(dom, {
    clipboardData: {
      getData: () => "",
      items: types.map((type) => ({
        getAsFile: () => (type.startsWith("text/") ? null : fileOf(type)),
        type,
      })),
    },
  });
  fireEvent(dom, event);
  return event.defaultPrevented;
};

const dropOn = (dom: Element, files: File[]) =>
  fireEvent.drop(dom, { dataTransfer: { files, getData: () => "" } });

describe("pasting", () => {
  it.each(["image/png", "video/mp4"])("uploads %s", (type) => {
    expect(paste(["text/html", type])).toBe(true);
    expect(uploadMedia).toHaveBeenCalledWith(expect.objectContaining({ type }));
  });

  it("leaves text and other files alone", () => {
    paste(["text/plain", "application/pdf"]);
    expect(uploadMedia).not.toHaveBeenCalled();
  });
});

describe("dropping", () => {
  it.each(["image/jpeg", "video/mp4"])("uploads %s", (type) => {
    dropOn(page().dom, [fileOf(type)]);
    expect(uploadMedia).toHaveBeenCalledWith(expect.objectContaining({ type }));
  });

  it.each([
    ["nothing", []],
    ["a document", [fileOf("application/pdf")]],
  ])("does not upload %s", (_what, files) => {
    dropOn(page().dom, files);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it("does not upload a picture that only moved inside the text", () => {
    const view = page();
    Object.assign(view, {
      dragging: { move: true, slice: view.state.doc.slice(0, 2) },
    });
    dropOn(view.dom, [fileOf("image/png")]);
    expect(uploadMedia).not.toHaveBeenCalled();
  });
});

describe("Mod-Enter", () => {
  const pressOn = (dom: Element) =>
    fireEvent.keyDown(dom, { ctrlKey: true, key: "Enter" });

  it("submits instead of inserting a line break", () => {
    const onSubmit = vi.fn();
    const view = page(onSubmit);
    pressOn(view.dom);
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(view.dom.querySelector("br")).toBeNull();
  });

  it("breaks the line where nothing waits for it", () => {
    const view = page();
    pressOn(view.dom);
    expect(view.dom.querySelector("br")).not.toBeNull();
  });

  it("leaves Enter alone", () => {
    const onSubmit = vi.fn();
    fireEvent.keyDown(page(onSubmit).dom, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

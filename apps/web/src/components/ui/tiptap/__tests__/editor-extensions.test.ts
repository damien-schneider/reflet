import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createExtensions } from "@/components/ui/tiptap/editor-extensions";

describe("createExtensions", () => {
  const editors: Editor[] = [];

  afterEach(() => {
    for (const editor of editors.splice(0)) {
      editor.destroy();
    }
  });

  const createEditor = (
    options: Partial<Parameters<typeof createExtensions>[0]>
  ) => {
    const editor = new Editor({
      extensions: createExtensions({
        onImageUpload: vi.fn(),
        onVideoUpload: vi.fn(),
        placeholder: "Write...",
        ...options,
      }),
    });
    editors.push(editor);
    return editor;
  };

  it("refuses text beyond maxLength, and allows it without a limit", () => {
    const limited = createEditor({ maxLength: 5 });
    limited.commands.insertContent("123456789");
    expect(limited.getText()).toBe("");

    const unlimited = createEditor({});
    unlimited.commands.insertContent("123456789");
    expect(unlimited.getText()).toBe("123456789");
  });

  it("submits on Mod-Enter instead of inserting a line break", () => {
    const onSubmit = vi.fn();
    const editor = createEditor({ onSubmit });
    editor.commands.insertContent("Ship it");
    editor.commands.keyboardShortcut("Mod-Enter");
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(editor.getHTML()).toBe("<p>Ship it</p>");
  });
});

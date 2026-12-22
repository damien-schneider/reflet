import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createExtensions } from "@/components/ui/tiptap/editor-extensions";
import { ImageBubbleMenu } from "@/components/ui/tiptap/image/image-bubble-menu";

const editors: Editor[] = [];

const openEditor = (image: string) => {
  const editor = new Editor({
    content: `<p>Intro</p>${image}`,
    element: document.body.appendChild(document.createElement("div")),
    extensions: createExtensions({
      onImageUpload: vi.fn(),
      onVideoUpload: vi.fn(),
      placeholder: "",
    }),
  });
  editors.push(editor);
  return editor;
};

const selectImage = (editor: Editor) =>
  act(() => {
    editor.commands.setNodeSelection(editor.state.doc.content.size - 1);
  });

afterEach(() => {
  cleanup();
  for (const editor of editors.splice(0)) {
    editor.view.dom.parentElement?.remove();
    editor.destroy();
  }
});

describe("ImageBubbleMenu", () => {
  it("comes up only while an image is selected", () => {
    const editor = openEditor('<img src="https://example.com/a.png">');
    render(<ImageBubbleMenu editor={editor} />);
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();

    selectImage(editor);
    expect(
      screen.getByRole("toolbar", { name: "Image alignment" })
    ).toBeVisible();

    act(() => {
      editor.commands.setTextSelection(1);
    });
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
  });

  it("aligns the image and shows which way it stands", async () => {
    const editor = openEditor('<img src="https://example.com/a.png">');
    render(<ImageBubbleMenu editor={editor} />);
    selectImage(editor);
    expect(
      screen.getByRole("button", { name: "Align center" })
    ).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: "Align left" }));
    expect(editor.getAttributes("image").align).toBe("left");
    expect(screen.getByRole("button", { name: "Align left" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("takes an alignment it does not know for the middle", () => {
    const editor = openEditor(
      '<img src="https://example.com/a.png" data-align="sideways">'
    );
    render(<ImageBubbleMenu editor={editor} />);
    selectImage(editor);
    expect(
      screen.getByRole("button", { name: "Align center" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("stands over the middle of the image", () => {
    const editor = openEditor('<img src="https://example.com/a.png">');
    const image = editor.view.dom.querySelector("img");
    vi.spyOn(editor.view.dom, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 800, 600)
    );
    if (image) {
      vi.spyOn(image, "getBoundingClientRect").mockReturnValue(
        new DOMRect(100, 200, 300, 150)
      );
    }
    render(<ImageBubbleMenu editor={editor} />);
    selectImage(editor);
    expect(screen.getByRole("toolbar").parentElement).toHaveStyle({
      left: "250px",
      top: "160px",
    });
  });
});

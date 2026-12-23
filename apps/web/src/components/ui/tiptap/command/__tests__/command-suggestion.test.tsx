import { act, fireEvent, render, screen } from "@testing-library/react";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it, vi } from "vitest";
import { createSlashCommandExtension } from "@/components/ui/tiptap/command/command-suggestion";
import { pretendLayout } from "@/testing/fake-layout";

function Page({ onReady }: { onReady: (editor: Editor) => void }) {
  const editor = useEditor({
    editorProps: { attributes: { "aria-label": "Text", role: "textbox" } },
    extensions: [StarterKit, createSlashCommandExtension({})],
    immediatelyRender: false,
    onCreate: (created) => onReady(created.editor),
  });
  return <EditorContent editor={editor} />;
}

// jsdom has no layout, and the menu asks where the slash is.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(),
  getClientRects: () => [],
});
pretendLayout();

const openPage = () =>
  new Promise<Editor>((resolve) => {
    render(<Page onReady={resolve} />);
  });

const type = async (text: string): Promise<Editor> => {
  const editor = await openPage();
  await act(async () => {
    editor.commands.insertContent(text);
    // The menu looks up what fits on its own time.
    await new Promise((resolve) => setTimeout(resolve));
  });
  return editor;
};

const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent);

const press = (key: string) =>
  fireEvent.keyDown(screen.getByLabelText("Text"), { key });

describe("the slash menu", () => {
  it("offers every block after a slash", async () => {
    await type("/");
    expect(optionNames()).toHaveLength(8);
  });

  it("only offers what was typed", async () => {
    await type("/bul");
    expect(optionNames()).toEqual([expect.stringContaining("Bullet list")]);
  });

  it("writes the chosen block with the keyboard", async () => {
    const editor = await type("/");
    press("ArrowDown");
    press("Enter");
    expect(editor.getHTML()).toContain("<h2></h2>");
    expect(editor.getText()).not.toContain("/");
  });

  it("lets the text say which option is chosen", async () => {
    await type("/");
    const chosen = () =>
      screen.getByRole("option", { selected: true }).getAttribute("id");
    const text = screen.getByRole("combobox", { name: "Text" });
    expect(text).toHaveAttribute("aria-expanded", "true");
    expect(text).toHaveAttribute(
      "aria-controls",
      screen.getByRole("listbox", { name: "Insert block" }).id
    );
    expect(text).toHaveAttribute("aria-activedescendant", chosen());
    press("ArrowDown");
    expect(chosen()).not.toBe(screen.getAllByRole("option")[0]?.id);
    expect(text).toHaveAttribute("aria-activedescendant", chosen());
  });

  it("is only a text again once the menu is gone", async () => {
    await type("/");
    press("Escape");
    const text = screen.getByRole("textbox", { name: "Text" });
    expect(text).not.toHaveAttribute("aria-expanded");
    expect(text).not.toHaveAttribute("aria-controls");
    expect(text).not.toHaveAttribute("aria-activedescendant");
  });

  it("goes away on Escape and keeps the text", async () => {
    const editor = await type("/");
    press("Escape");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(editor.getText()).toBe("/");
  });

  it("keeps the Escape that closed it from closing the dialog around it", async () => {
    const closeDialog = vi.fn<(event: Event) => void>();
    document.addEventListener("keydown", closeDialog);
    await type("/");
    press("Escape");
    expect(closeDialog).not.toHaveBeenCalled();
    press("Escape");
    expect(closeDialog).toHaveBeenCalledOnce();
    document.removeEventListener("keydown", closeDialog);
  });
});

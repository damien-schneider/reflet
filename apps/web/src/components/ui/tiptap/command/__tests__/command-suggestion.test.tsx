import { act, fireEvent, render, screen } from "@testing-library/react";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it, vi } from "vitest";
import {
  createSlashCommandExtension,
  findAppendTarget,
} from "@/components/ui/tiptap/command/command-suggestion";

let editor: Editor | null = null;

function Page() {
  editor = useEditor({
    editorProps: { attributes: { "aria-label": "Text", role: "textbox" } },
    extensions: [StarterKit, createSlashCommandExtension({})],
    immediatelyRender: false,
  });
  return <EditorContent editor={editor} />;
}

// jsdom has no layout, and the menu asks where the slash is.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(),
  getClientRects: () => [],
});
Object.assign(Element.prototype, { scrollIntoView: vi.fn() });
vi.stubGlobal(
  "ResizeObserver",
  class {
    disconnect = vi.fn();
    observe = vi.fn();
    unobserve = vi.fn();
  }
);

const type = async (text: string) => {
  render(<Page />);
  await screen.findByRole("textbox");
  await act(async () => {
    editor?.commands.insertContent(text);
    // The menu looks up what fits on its own time.
    await new Promise((resolve) => setTimeout(resolve));
  });
};

const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent);

const press = (key: string) =>
  fireEvent.keyDown(screen.getByRole("textbox"), { key });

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
    await type("/");
    press("ArrowDown");
    press("Enter");
    expect(editor?.getHTML()).toContain("<h2></h2>");
    expect(editor?.getText()).not.toContain("/");
  });

  it("goes away on Escape and keeps the text", async () => {
    await type("/");
    press("Escape");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(editor?.getText()).toBe("/");
  });
});

describe("where the menu goes", () => {
  it("stands on the page when the editor does", () => {
    expect(findAppendTarget(null)).toBe(document.body);
    const outside = document.createElement("div");
    document.body.append(outside);
    expect(findAppendTarget(outside)).toBe(document.body);
    outside.remove();
  });

  it.each(["dialog", "alertdialog"])(
    "stands inside the %s that holds the editor, or it could not be used",
    (role) => {
      const surface = document.createElement("div");
      surface.setAttribute("role", role);
      const inside = document.createElement("div");
      surface.append(inside);
      expect(findAppendTarget(inside)).toBe(surface);
    }
  );
});

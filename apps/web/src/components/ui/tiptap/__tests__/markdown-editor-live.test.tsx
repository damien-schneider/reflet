import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TiptapMarkdownEditor } from "@/components/ui/tiptap/markdown-editor";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("@/components/ui/tiptap/media/use-media-upload", () => ({
  useMediaUpload: () => ({ isUploading: false, uploadMedia: vi.fn() }),
}));

pretendLayout();

const paste = (target: Element, text: string) => {
  const event = createEvent.paste(target, {
    clipboardData: {
      getData: (type: string) => (type === "text/plain" ? text : ""),
      items: [],
    },
  });
  fireEvent(target, event);
};

describe("TiptapMarkdownEditor while somebody writes", () => {
  it("counts every letter, also when nobody keeps the value", async () => {
    const onChange = vi.fn();
    render(
      <TiptapMarkdownEditor
        aria-label="Text"
        maxLength={20}
        onChange={onChange}
        value="Hi"
      />
    );
    const text = await screen.findByText("Hi");
    expect(screen.getByText("2/20")).toBeInTheDocument();
    paste(text, "Hello ");
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByText("8/20")).toBeInTheDocument();
  });

  it("submits with what is there now", async () => {
    const early = vi.fn();
    const late = vi.fn();
    const { rerender } = render(
      <TiptapMarkdownEditor
        aria-label="Text"
        onChange={vi.fn()}
        onSubmit={early}
        value="Hi"
      />
    );
    const text = await screen.findByText("Hi");
    rerender(
      <TiptapMarkdownEditor
        aria-label="Text"
        onChange={vi.fn()}
        onSubmit={late}
        value="Hi"
      />
    );
    fireEvent.keyDown(text, { ctrlKey: true, key: "Enter" });
    expect(late).toHaveBeenCalledOnce();
    expect(early).not.toHaveBeenCalled();
  });
});

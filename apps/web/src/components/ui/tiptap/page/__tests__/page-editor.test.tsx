import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { toLinkHref } from "@/components/ui/tiptap/page/link-href";
import { PageEditor } from "@/components/ui/tiptap/page/page-editor";
import { TiptapTitleEditor } from "@/components/ui/tiptap/title-editor";

vi.mock("@/components/ui/tiptap/media/use-image-upload", () => ({
  useImageUpload: () => ({ isUploading: false, uploadImage: vi.fn() }),
}));
vi.mock("@/components/ui/tiptap/media/use-media-upload", () => ({
  useMediaUpload: () => ({ isUploading: false, uploadMedia: vi.fn() }),
}));

// jsdom has no layout, and ProseMirror asks where the cursor is.
Object.defineProperty(Range.prototype, "getClientRects", { value: () => [] });
Object.defineProperty(Range.prototype, "getBoundingClientRect", {
  value: () => new DOMRect(),
});

const TEXT = "# Exports\n\n* One\n* Two";

function Page({ onText, onTitle }: Record<"onText" | "onTitle", () => void>) {
  return (
    <PageEditor
      aria-label="Text"
      head={(focusText) => (
        <TiptapTitleEditor
          aria-label="Title"
          onChange={onTitle}
          onEnter={focusText}
          value="Faster exports"
        />
      )}
      onChange={onText}
      placeholder="Write the notes"
      value={TEXT}
    />
  );
}

describe("PageEditor", () => {
  it("reports no change before somebody types", async () => {
    const onText = vi.fn();
    const onTitle = vi.fn();
    render(<Page onText={onText} onTitle={onTitle} />);

    await waitFor(() => expect(screen.getByText("One")).toBeInTheDocument());
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(onTitle).not.toHaveBeenCalled();
    expect(onText).not.toHaveBeenCalled();
  });

  it("moves to the text on Enter at once, so no letter lands in the title", async () => {
    const user = userEvent.setup();
    render(<Page onText={vi.fn()} onTitle={vi.fn()} />);
    const title = await screen.findByRole("textbox", { name: "Title" });

    title.focus();
    await user.keyboard("{Enter}");

    expect(title).not.toHaveFocus();
    expect(document.activeElement).toHaveTextContent("Exports");
  });
});

describe("the formatting bar", () => {
  it("dresses every tool the same, the one that opens a popover too", async () => {
    render(<Page onText={vi.fn()} onTitle={vi.fn()} />);
    const bar = await screen.findByRole("toolbar", { name: "Formatting" });
    const looks = within(bar)
      .getAllByRole("button")
      .map(({ className, dataset }) => ({
        className,
        control: dataset.controlUi,
        size: dataset.size,
        slot: dataset.slot,
      }));

    expect(looks).toHaveLength(7);
    expect(new Set(looks.map((look) => JSON.stringify(look))).size).toBe(1);
    expect(looks[0]).toMatchObject({ control: "toolbar", slot: "button" });
  });

  it("opens the address field from the link tool", async () => {
    const user = userEvent.setup();
    render(<Page onText={vi.fn()} onTitle={vi.fn()} />);

    await user.click(await screen.findByRole("button", { name: "Link" }));

    expect(
      await screen.findByRole("textbox", { name: "Address of the link" })
    ).toBeInTheDocument();
  });
});

describe("toLinkHref", () => {
  it.each([
    ["reflet.app/docs", "https://reflet.app/docs"],
    ["https://reflet.app", "https://reflet.app"],
    ["mailto:hello@reflet.app", "mailto:hello@reflet.app"],
    ["/pricing", "/pricing"],
    ["#exports", "#exports"],
    ["   ", ""],
  ])("turns %j into %j", (typed, href) => {
    expect(toLinkHref(typed)).toBe(href);
  });
});

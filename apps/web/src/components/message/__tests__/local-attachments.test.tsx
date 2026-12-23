import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Attachment } from "@/components/message/attachment-list";
import { AttachmentList } from "@/components/message/attachment-list";

/** Addresses that open a file right now. */
const open = new Set<string>();

const onDevice = (
  filename: string,
  contentType: string,
  rest?: Partial<Attachment>
): Attachment => ({
  contentType,
  filename,
  local: { file: new File(["x"], filename), id: filename },
  url: null,
  ...rest,
});

beforeEach(() => {
  let made = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
    made += 1;
    open.add(`blob:${made}`);
    return `blob:${made}`;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => {
    open.delete(url);
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  open.clear();
});

it("opens a file from this device, and only while it is on screen", () => {
  const { rerender } = render(
    <StrictMode>
      <AttachmentList
        attachments={[
          onDevice("shot.png", "image/png"),
          onDevice("seats.pdf", "application/pdf"),
        ]}
      />
    </StrictMode>
  );
  const addresses = screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));
  expect(addresses).toEqual([...open]);
  expect(screen.getByRole("img", { name: "shot.png" })).toBeVisible();

  rerender(
    <StrictMode>
      <AttachmentList attachments={[]} />
    </StrictMode>
  );
  expect(open.size).toBe(0);
});

it("says which of two files with the same name goes", async () => {
  const twin = (id: string) =>
    onDevice("shot.png", "image/png", {
      local: { file: new File([id], "shot.png"), id },
    });
  const onRemove = vi.fn<(attachment: Attachment) => void>();
  render(
    <AttachmentList
      attachments={[twin("first"), twin("second")]}
      onRemove={onRemove}
    />
  );
  const [, second] = screen.getAllByRole("button", { name: "Remove shot.png" });
  await userEvent.click(second ?? document.body);
  expect(onRemove.mock.lastCall?.[0].local?.id).toBe("second");
});

it("keeps saying what is wrong with a file from this device", () => {
  render(
    <AttachmentList
      attachments={[
        onDevice("shot.png", "image/png", { skipped: "upload_failed" }),
      ]}
    />
  );
  expect(screen.getByText("Upload failed")).toBeVisible();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

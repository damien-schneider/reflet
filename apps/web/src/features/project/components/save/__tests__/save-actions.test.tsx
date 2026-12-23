import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { SaveActions } from "@/features/project/components/save/save-actions";
import { SaveNotice } from "@/features/project/components/save/save-notice";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

type Draft = ComponentProps<typeof SaveActions>["draft"];
type Status = Draft["status"];

/** A settings page with one edit. The test says how the save went. */
function Page({ outcome }: { outcome: Status }) {
  const [isDirty, setIsDirty] = useState(true);
  const [isSent, setIsSent] = useState(false);
  const status = isSent ? outcome : "idle";
  const draft = {
    discard: () => setIsDirty(false),
    error: status === "idle" && isDirty ? "The server is away" : null,
    isDirty: isDirty && status !== "saved",
    isSending: status === "saving",
    name: "Workspace",
    save: async () => setIsSent(true),
    status,
  };
  return (
    <>
      <SaveActions draft={draft} />
      <SaveNotice draft={draft} />
    </>
  );
}

const save = () => screen.getByRole("button", { name: /Save changes|Saving/ });

it("keeps the focus on Save while it saves and after", async () => {
  const { rerender } = render(<Page outcome="saving" />);
  await userEvent.click(save());
  expect(save()).toHaveTextContent("Saving…");
  expect(save()).toHaveAttribute("aria-disabled", "true");
  expect(save()).not.toHaveAttribute("disabled");
  rerender(<Page outcome="saved" />);
  expect(save()).toHaveFocus();
});

it.each(["Discard", "Try again"])(
  "moves the focus to Save when %s goes away",
  async (name) => {
    render(<Page outcome="saving" />);
    await userEvent.click(screen.getByRole("button", { name }));
    expect(screen.queryByRole("button", { name })).toBeNull();
    await waitFor(() => expect(save()).toHaveFocus());
  }
);

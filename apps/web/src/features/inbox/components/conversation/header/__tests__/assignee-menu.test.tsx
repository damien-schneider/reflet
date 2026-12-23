import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AssigneeMenu } from "@/features/inbox/components/conversation/header/assignee-menu";

const MEMBERS = [
  { email: "alice@example.com", id: "m1", name: "Alice Smith" },
  { email: "bob@example.com", id: "m2", name: "Bob Jones" },
  { email: "carol@example.com", id: "m3" },
];

const renderMenu = (assignedTo?: string) => {
  const onAssign = vi.fn();
  render(
    <AssigneeMenu
      assignedTo={assignedTo}
      members={MEMBERS}
      onAssign={onAssign}
      viewerId="m2"
    />
  );
  return onAssign;
};

describe("AssigneeMenu", () => {
  it("says on its button whose conversation it is", () => {
    renderMenu("m1");
    expect(
      screen.getByRole("button", { name: "Assigned to Alice Smith" })
    ).toBeVisible();
  });

  it("asks for somebody while nobody has it", () => {
    renderMenu();
    expect(
      screen.getByRole("button", { name: "Assign to someone" })
    ).toBeVisible();
  });

  it("puts you first and names people without a name by their email", async () => {
    renderMenu("m1");
    await userEvent.click(
      screen.getByRole("button", { name: "Assigned to Alice Smith" })
    );
    const items = await screen.findAllByRole("menuitemradio");
    const names = items.map((item) => item.textContent);
    expect(names[0]).toBe("Nobody yet");
    expect(names[1]).toContain("Bob Jones (you)");
    expect(names[3]).toContain("carol");
  });

  it("gives the conversation to somebody, or back to nobody", async () => {
    const onAssign = renderMenu("m1");
    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(
      await screen.findByRole("menuitemradio", { name: /Bob Jones/ })
    );
    expect(onAssign).toHaveBeenLastCalledWith("m2");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await userEvent.keyboard("a");
    await userEvent.click(
      await screen.findByRole("menuitemradio", { name: "Nobody yet" })
    );
    expect(onAssign).toHaveBeenLastCalledWith(undefined);
  });

  it("leaves the focus on its button after A, not on the first control", async () => {
    render(
      <section aria-label="Conversation" tabIndex={-1}>
        <a href="/inbox">Back to the inbox</a>
        <AssigneeMenu
          assignedTo="m1"
          members={MEMBERS}
          onAssign={vi.fn()}
          viewerId="m2"
        />
      </section>
    );
    act(() => screen.getByRole("region").focus());
    await userEvent.keyboard("a");
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(
      screen.getByRole("button", { name: "Assigned to Alice Smith" })
    ).toHaveFocus();
  });
});

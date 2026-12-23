import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ListControls } from "@/components/list/list-controls";
import { TextMenu } from "@/components/list/text-menu";

const SORTS = [
  { label: "Most votes", value: "votes" },
  { label: "Newest", value: "newest" },
] as const;

function Filters({ onClear = vi.fn() }: { onClear?: () => void }) {
  const [labels, setLabels] = useState(["Planned", "Dashboard"]);
  return (
    <ListControls
      filters={labels.map((label) => ({
        id: label,
        label,
        onRemove: () => setLabels(labels.filter((other) => other !== label)),
      }))}
      onClearFilters={onClear}
    />
  );
}

describe("ListControls", () => {
  it("takes one filter off and keeps focus in the row", async () => {
    const user = userEvent.setup();
    render(<Filters />);

    await user.click(
      screen.getByRole("button", { name: "Remove filter: Planned" })
    );

    expect(
      screen.queryByRole("button", { name: "Remove filter: Planned" })
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Remove filter: Dashboard" })
    ).toHaveFocus();
  });

  it("offers to clear them all while there is more than one", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<Filters onClear={onClear} />);

    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClear).toHaveBeenCalledOnce();

    await user.click(
      screen.getByRole("button", { name: "Remove filter: Dashboard" })
    );
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  });

  it("shows no filter list when nothing is filtered", () => {
    render(<ListControls search={<p>Search</p>} />);

    expect(screen.queryByRole("list", { name: "Active filters" })).toBeNull();
  });
});

describe("TextMenu", () => {
  it("says what is chosen and changes it from the menu", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TextMenu
        label="Sort by"
        onValueChange={onValueChange}
        options={SORTS}
        value="votes"
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Sort by: Most votes" })
    );
    const menu = within(await screen.findByRole("menu"));
    expect(
      menu.getByRole("menuitemradio", { name: "Most votes" })
    ).toHaveAttribute("aria-checked", "true");
    await user.click(menu.getByRole("menuitemradio", { name: "Newest" }));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("newest");
  });

  it("stays quiet when the same choice is picked again", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TextMenu
        label="Sort by"
        onValueChange={onValueChange}
        options={SORTS}
        value="votes"
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Sort by: Most votes" })
    );
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Most votes" })
    );

    expect(onValueChange).not.toHaveBeenCalled();
  });
});

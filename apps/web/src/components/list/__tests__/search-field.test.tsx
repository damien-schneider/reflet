import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SearchField } from "@/components/list/search-field";

function Search({
  initialValue = "",
  slashToFocus,
}: {
  initialValue?: string;
  slashToFocus?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <SearchField
      label="Search requests"
      onValueChange={setValue}
      slashToFocus={slashToFocus}
      value={value}
    />
  );
}

const getField = () =>
  screen.getByRole("searchbox", { name: "Search requests" });

describe("SearchField", () => {
  it("clears from its button and keeps focus in the field", async () => {
    const user = userEvent.setup();
    render(<Search />);

    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    await user.type(getField(), "dark");
    expect(getField()).toHaveValue("dark");
    await user.click(screen.getByRole("button", { name: "Clear search" }));

    expect(getField()).toHaveValue("");
    expect(getField()).toHaveFocus();
  });

  it("keeps every letter while the page is busy", async () => {
    const onValueChange = vi.fn();
    render(
      <SearchField
        label="Search requests"
        onValueChange={onValueChange}
        value=""
      />
    );
    await userEvent.type(getField(), "dark");
    expect(getField()).toHaveValue("dark");
    expect(onValueChange).toHaveBeenLastCalledWith("dark");
  });

  it("clears on Escape first and leaves on the second one", async () => {
    const user = userEvent.setup();
    render(<Search initialValue="dark" />);

    await user.click(getField());
    await user.keyboard("{Escape}");
    expect(getField()).toHaveValue("");
    expect(getField()).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(getField()).not.toHaveFocus();
  });

  it("takes focus from the slash key only where the page asks for it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Search />);
    await user.keyboard("/");
    expect(getField()).not.toHaveFocus();
    unmount();

    render(<Search slashToFocus />);
    await user.keyboard("/");
    expect(getField()).toHaveFocus();
    expect(getField()).toHaveValue("");
  });
});

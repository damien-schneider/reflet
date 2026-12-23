import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VersionField } from "@/features/changelog/components/publication/facts/version-field";
import { numberingOf } from "@/features/changelog/lib/editor/versions";

const numbering = numberingOf(
  {
    autoVersioning: true,
    current: "4.1",
    defaultIncrement: "minor",
    major: "v5.0.0",
    minor: "v4.2.0",
    patch: "v4.1.1",
  },
  undefined
);

const onChange = vi.fn();

const openField = async (value = "4.2") => {
  const user = userEvent.setup();
  render(
    <VersionField numbering={numbering} onChange={onChange} value={value} />
  );
  await user.click(screen.getByRole("button", { name: `Version: ${value}` }));
  return user;
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("VersionField", () => {
  it("takes one of the next numbers with a click", async () => {
    onChange.mockResolvedValue(null);
    const user = await openField();
    expect(screen.getByText("The last release was 4.1.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /^5\.0/u }));
    expect(onChange).toHaveBeenCalledWith("5.0");
    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Version" })).toBeNull()
    );
  });

  it("stays open and says why a number was refused", async () => {
    onChange.mockResolvedValue("Version 4.1 is already used.");
    const user = await openField();
    const field = screen.getByRole("textbox", { name: "Version" });
    await user.clear(field);
    await user.type(field, "4.1{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Version 4.1 is already used."
    );
    expect(field).toBeInvalid();
  });

  it("saves nothing when the number did not change", async () => {
    const user = await openField();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CharacterLimitField } from "@/features/surveys/components/editor/fields/question/character-limit-field";

describe("CharacterLimitField", () => {
  it("keeps an invalid limit on screen with the reason instead of reverting", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<CharacterLimitField onSave={onSave} saved={1000} />);
    const field = screen.getByLabelText("Character limit");

    await user.clear(field);
    await user.type(field, "0");
    await user.tab();

    expect(field).toHaveValue(0);
    expect(
      screen.getByText(
        "The character limit must be a whole number from 1 to 10,000."
      )
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    await user.clear(field);
    await user.type(field, "280{Enter}");

    expect(onSave).toHaveBeenCalledWith(280);
    expect(
      screen.queryByText(/The character limit must be/)
    ).not.toBeInTheDocument();
  });
});

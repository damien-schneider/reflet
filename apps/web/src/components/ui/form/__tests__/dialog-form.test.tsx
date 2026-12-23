import { Input } from "@ctrl-ui/react/ui/input";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";

const onDone = vi.fn();
const onSubmit = vi.fn(async () => undefined);

function Booking() {
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  return (
    <FormDialog onOpenChange={vi.fn()} open title="Book a room">
      <DialogForm
        aside="Two people hear about it."
        failure="Couldn’t book the room. Try again."
        onDone={onDone}
        onSubmit={onSubmit}
        problems={{
          name: name ? null : "Give it a name.",
          until: until > from ? null : "The end must come after the start.",
        }}
        submitLabel="Book"
      >
        <FormField label="Name" name="name">
          <Input onChange={(event) => setName(event.target.value)} />
        </FormField>
        <FormField isOptional label="From" name="from">
          <Input onChange={(event) => setFrom(event.target.value)} />
        </FormField>
        <FormField hint="It stays free after." label="Until" name="until">
          <Input onChange={(event) => setUntil(event.target.value)} />
        </FormField>
      </DialogForm>
    </FormDialog>
  );
}

const field = (name: string) => screen.getByRole("textbox", { name });
const book = () =>
  userEvent.click(screen.getByRole("button", { name: "Book" }));

beforeEach(() => {
  onDone.mockClear();
  onSubmit.mockReset();
  onSubmit.mockResolvedValue(undefined);
  render(<Booking />);
});

describe("DialogForm", () => {
  it("keeps its button awake, and says nothing before it is pressed", () => {
    expect(screen.getByRole("button", { name: "Book" })).not.toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(field("Name")).toBeValid();
    expect(screen.getByText("Two people hear about it.")).toBeVisible();
  });

  it("says what is missing at each field and goes to the first", async () => {
    await book();
    expect(field("Name")).toHaveFocus();
    expect(field("Name")).toHaveAccessibleDescription("Give it a name.");
    expect(field("Until")).toHaveAccessibleDescription(
      "It stays free after. The end must come after the start."
    );
    expect(field("From, optional")).toBeValid();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets go of a problem that another field solves", async () => {
    await userEvent.type(field("Name"), "Olive");
    await userEvent.type(field("From, optional"), "5");
    await userEvent.type(field("Until"), "4");
    await book();
    expect(field("Until")).toBeInvalid();
    await userEvent.clear(field("From, optional"));
    await userEvent.type(field("From, optional"), "3");
    expect(field("Until")).toBeValid();
    await book();
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
  });

  it("stays open with the reason when the server refuses, and can be pressed again", async () => {
    onSubmit.mockRejectedValueOnce(new ConvexError("That room is taken."));
    onSubmit.mockRejectedValueOnce(new Error("offline"));
    await userEvent.type(field("Name"), "Olive");
    await userEvent.type(field("Until"), "4");
    await book();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That room is taken."
    );
    await book();
    expect(await screen.findByText(/^Couldn’t book the room/)).toBeVisible();
    await book();
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
  });
});

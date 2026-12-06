import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EditMonitorDialog } from "@/features/status/components/edit-monitor-dialog";

const renderDialog = (onSave = vi.fn().mockResolvedValue(undefined)) => {
  const onOpenChange = vi.fn();
  render(
    <EditMonitorDialog
      groupNames={["Core", "Edge"]}
      monitor={{
        expectedStatusCodes: [200, 204],
        groupName: "Core",
        name: "api.example.com",
      }}
      onOpenChange={onOpenChange}
      onSave={onSave}
      open
    />
  );
  return { onOpenChange, onSave };
};

describe("EditMonitorDialog", () => {
  it("renames the monitor and takes it out of its group", async () => {
    const user = userEvent.setup();
    const { onOpenChange, onSave } = renderDialog();

    const name = screen.getByLabelText("Name");
    await user.clear(name);
    await user.type(name, "  Public API ");
    await user.clear(screen.getByLabelText("Group"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(onSave).toHaveBeenCalledWith({
      bodyKeyword: null,
      expectedStatusCodes: [200, 204],
      groupName: null,
      name: "Public API",
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("stays open when the server refuses the change", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog(
      vi.fn().mockRejectedValue(new Error("Name is required"))
    );

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

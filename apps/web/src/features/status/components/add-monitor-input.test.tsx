import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddMonitorInput } from "@/features/status/components/add-monitor-input";

const addMonitor = async (typedUrl: string) => {
  const user = userEvent.setup();
  const onAdd = vi.fn().mockResolvedValue(undefined);
  render(<AddMonitorInput onAdd={onAdd} />);

  await user.click(screen.getByRole("button", { name: "Add monitor" }));
  await user.type(
    screen.getByRole("textbox", { name: "URL to monitor" }),
    typedUrl
  );
  await user.click(screen.getByRole("button", { name: "Add" }));
  return onAdd;
};

describe("AddMonitorInput", () => {
  it("adds https to a bare host even when it starts with “http”", async () => {
    const onAdd = await addMonitor("httpbin.org/get");

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "httpbin.org/get",
        url: "https://httpbin.org/get",
      })
    );
  });

  it("drops only a leading www from the suggested name", async () => {
    const onAdd = await addMonitor("https://newwww.example.com/");

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ name: "newwww.example.com" })
    );
  });
});

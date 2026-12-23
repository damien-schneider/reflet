import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TitleLines } from "@/components/marketing/heading/title-lines";

describe("TitleLines", () => {
  it("reads as one sentence", () => {
    render(
      <h1>
        <TitleLines lines={["One place to listen.", "Self-host it."]} />
      </h1>
    );
    expect(screen.getByRole("heading")).toHaveTextContent(
      "One place to listen. Self-host it."
    );
  });

  it("keeps a word with a hyphen on one line", () => {
    render(<TitleLines lines={["Self-host it."]} />);
    expect(screen.getByText("Self-host")).toHaveClass("whitespace-nowrap");
  });

  it("takes a line that says the same word twice", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<TitleLines lines={["the more the better"]} />);
    expect(screen.getAllByText("the")).toHaveLength(2);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

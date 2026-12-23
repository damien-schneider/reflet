import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import { beforeEach, describe, expect, it } from "vitest";
import { CodeChoice } from "@/components/docs/code/code-choice";

const OPTIONS = [
  { content: <p>Next.js code</p>, label: "Next.js", value: "next" },
  { content: <p>Vite code</p>, label: "Vite", value: "vite" },
];

const renderChoice = () =>
  render(
    <Provider>
      <CodeChoice legend="Your framework" options={OPTIONS} topic="framework" />
    </Provider>
  );

describe("CodeChoice", () => {
  beforeEach(() => window.localStorage.clear());

  it("shows the first option, and names the group", () => {
    renderChoice();

    expect(
      screen.getByRole("group", { name: "Your framework" })
    ).toBeInTheDocument();
    expect(screen.getByText("Next.js code")).toBeVisible();
    expect(screen.getByText("Vite code")).not.toBeVisible();
  });

  it("remembers what was picked for the next page", async () => {
    const user = userEvent.setup();
    const { unmount } = renderChoice();
    await user.click(screen.getByRole("button", { name: "Vite" }));
    expect(screen.getByText("Vite code")).toBeVisible();
    unmount();

    renderChoice();
    expect(await screen.findByText("Vite code")).toBeVisible();
    expect(screen.getByRole("button", { name: "Vite" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CommandRow } from "@/components/developer/command-row";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import { SecretOnceCard } from "@/components/developer/secret-once-card";
import { StepList } from "@/components/developer/step-list";

const COMMAND = "npx reflet-cli init --public-key fb_pub_demo --yes";
const LONG_PROMPT = Array.from(
  { length: 12 },
  (_, line) => `Step ${line + 1}: read the codebase first.`
).join("\n");

const readClipboard = () => navigator.clipboard.readText();

describe("CommandRow", () => {
  it("copies the command and says so", async () => {
    const user = userEvent.setup();
    render(<CommandRow command={COMMAND} />);

    expect(screen.getByText(COMMAND)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy command" }));

    expect(await readClipboard()).toBe(COMMAND);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Copied to clipboard"
    );
  });
});

describe("CopyPrompt", () => {
  it("copies the whole prompt while only its start shows", async () => {
    const user = userEvent.setup();
    render(<CopyPrompt prompt={LONG_PROMPT} />);

    await user.click(
      screen.getByRole("button", { name: "Copy prompt for your agent" })
    );

    expect(await readClipboard()).toBe(LONG_PROMPT);
  });

  it("opens to the whole prompt and closes again", async () => {
    const user = userEvent.setup();
    render(<CopyPrompt prompt={LONG_PROMPT} />);

    const toggle = screen.getByRole("button", {
      name: "Show the whole prompt",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);

    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("has nothing to open when the prompt fits", () => {
    render(<CopyPrompt prompt="Add the Reflet feedback widget." />);

    expect(
      screen.queryByRole("button", { name: "Show the whole prompt" })
    ).toBeNull();
  });
});

describe("SecretOnceCard", () => {
  it("copies the secret and leaves only when told it is safe", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <SecretOnceCard
        onDismiss={onDismiss}
        secret="fb_sec_demo"
        title="Save the secret key for Staging now"
      />
    );

    const card = within(
      screen.getByRole("region", {
        name: "Save the secret key for Staging now",
      })
    );
    expect(card.getByText(/You won’t see it again/)).toBeInTheDocument();
    await user.click(card.getByRole("button", { name: "Copy secret" }));

    expect(await readClipboard()).toBe("fb_sec_demo");
    expect(onDismiss).not.toHaveBeenCalled();

    await user.click(card.getByRole("button", { name: "I saved it" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe("StepList", () => {
  it("numbers the steps and says which are done", () => {
    render(
      <StepList
        steps={[
          { id: "add", isDone: true, title: "Add the widget" },
          {
            content: <p>Waiting for the first visit</p>,
            id: "check",
            line: "This page notices by itself.",
            title: "Check it’s live",
          },
        ]}
      />
    );

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Done");
    expect(second).not.toHaveTextContent("Done");
    expect(second).toHaveTextContent("2");
    expect(second).toHaveTextContent("Waiting for the first visit");
    expect(
      screen.getByRole("heading", { name: "Check it’s live" })
    ).toBeInTheDocument();
  });
});

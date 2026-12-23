import { toast } from "@ctrl-ui/react/ui/toast";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Composer } from "@/components/message/composer/composer";
import type { ComposerMode } from "@/components/message/composer/composer-copy";

type HarnessProps = Partial<ComponentProps<typeof Composer>>;

function Harness({ onSend = () => Promise.resolve(), ...props }: HarnessProps) {
  const [value, setValue] = useState(props.value ?? "");
  const [mode, setMode] = useState<ComposerMode>("reply");
  return (
    <Composer
      audience={{ channel: "email", text: "Emailed to Sofia" }}
      onModeChange={setMode}
      recipientName="Sofia"
      {...props}
      mode={mode}
      onSend={onSend}
      onSent={setValue}
      onValueChange={setValue}
      value={value}
    />
  );
}

const CLOSED = "Reopen the conversation to reply.";

const field = () => screen.getByRole("textbox", { name: "Message" });

describe("Composer", () => {
  it("says who gets it and waits for text", async () => {
    render(<Harness />);
    expect(field()).toHaveAttribute("placeholder", "Reply to Sofia…");
    expect(field()).toHaveAccessibleDescription("Emailed to Sofia");
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toHaveAttribute("aria-disabled", "true");
    await userEvent.type(field(), "Hello");
    expect(send).not.toHaveAttribute("aria-disabled", "true");
  });

  it("sends with Ctrl+Enter, clears and keeps the cursor", async () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(<Harness onSend={onSend} />);
    await userEvent.type(field(), " Hello{Enter}Sofia ");
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    expect(onSend).toHaveBeenCalledWith({
      mode: "reply",
      text: "Hello\nSofia",
    });
    await waitFor(() => expect(field()).toHaveValue(""));
    expect(field()).toHaveFocus();
  });

  it("keeps the text when whoever sends it is not ready", async () => {
    const onSend = vi.fn(() => Promise.resolve(false));
    render(<Harness onSend={onSend} />);
    await userEvent.type(field(), "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(onSend).toHaveBeenCalled());
    expect(field()).toHaveValue("Hello");
    expect(screen.queryByText(/didn.t send/i)).not.toBeInTheDocument();
  });

  it("keeps the text when sending fails, until it is changed", async () => {
    render(<Harness onSend={() => Promise.reject(new Error("offline"))} />);
    await userEvent.type(field(), "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Your text is still here"
      )
    );
    expect(field()).toHaveValue("Hello");
    await userEvent.type(field(), "!");
    expect(screen.getByRole("status")).toHaveTextContent("Emailed to Sofia");
  });

  it("sends once while the first one is on its way", async () => {
    const onSend = vi.fn(() => new Promise(() => undefined));
    render(<Harness onSend={onSend} />);
    await userEvent.type(field(), "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledOnce();
    expect(field()).toHaveValue("Hello");
  });

  it("switches to a note and says who will not see it", async () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(<Harness onSend={onSend} />);
    const toggle = screen.getByRole("button", { name: "Note" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Only your team sees this. Sofia won’t."
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Team note" }),
      "Renews soon"
    );
    await userEvent.click(screen.getByRole("button", { name: "Add note" }));
    expect(onSend).toHaveBeenCalledWith({ mode: "note", text: "Renews soon" });
  });

  it("explains why nobody can write", async () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(<Harness disabledReason={CLOSED} onSend={onSend} sendOnEnter />);
    expect(field()).toHaveAttribute("aria-disabled", "true");
    expect(field()).toHaveAccessibleDescription(CLOSED);
    await userEvent.type(field(), "Hello{Enter}");
    expect(field()).toHaveValue("");
    expect(onSend).not.toHaveBeenCalled();
  });

  it("keeps the cursor and the words when it is closed while they type", async () => {
    const { rerender } = render(<Harness />);
    await userEvent.type(field(), "Tha");
    rerender(<Harness disabledReason={CLOSED} />);
    // A browser takes the focus from a disabled field, and jsdom does not.
    expect(field()).toBeEnabled();
    await userEvent.keyboard("nk you");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("Tha");
    rerender(<Harness />);
    await userEvent.keyboard("nk you");
    expect(field()).toHaveValue("Thank you");
  });

  it("sends files without text", async () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(<Harness hasAttachments onSend={onSend} />);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledWith({ mode: "reply", text: "" });
  });
});

describe("a message that fails after people went on", () => {
  const failLater = async (say: string) => {
    let fail = () => {};
    const onSend = () =>
      new Promise((_resolve, reject) => {
        fail = () => reject(new Error("offline"));
      });
    const notice = vi.spyOn(toast, "error");
    const view = render(<Harness onSend={onSend} />);
    await userEvent.type(field(), "Hello{Control>}{Enter}{/Control}");
    return {
      expectNotice: () => expect(notice).toHaveBeenCalledExactlyOnceWith(say),
      fail: () => act(async () => fail()),
      ...view,
    };
  };
  const LOST = "Your message wasn’t sent. It is kept as a draft.";

  it("says so in a notice when the composer is gone", async () => {
    const { expectNotice, fail, unmount } = await failLater(LOST);
    unmount();
    await fail();
    expectNotice();
  });

  it("does not mix it up with the note that is open now", async () => {
    const { expectNotice, fail } = await failLater(LOST);
    await userEvent.click(screen.getByRole("button", { name: "Note" }));
    await fail();
    expectNotice();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Only your team sees this. Sofia won’t."
    );
  });
});

/** Sends "Hello" and hands back the moment at which it is stored. */
const sendSlowly = async () => {
  let store = () => {};
  const onSend = () =>
    new Promise<void>((resolve) => {
      store = resolve;
    });
  render(
    <>
      <Harness onSend={onSend} />
      <button type="button">Elsewhere</button>
    </>
  );
  await userEvent.type(field(), "Hello{Control>}{Enter}{/Control}");
  return () => act(async () => store());
};

describe("the way out of the Composer", () => {
  it("is Escape, and the words stay", async () => {
    render(<Harness />);
    await userEvent.type(field(), "Half a sen{Escape}");
    expect(field()).not.toHaveFocus();
    expect(field()).toHaveValue("Half a sen");
  });

  it("holds when the message is stored after it", async () => {
    const store = await sendSlowly();
    await userEvent.keyboard("{Escape}");
    await store();
    expect(field()).toHaveValue("");
    expect(field()).not.toHaveFocus();
  });

  it("holds for people who went on somewhere else", async () => {
    const store = await sendSlowly();
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    await userEvent.click(elsewhere);
    await store();
    expect(field()).toHaveValue("");
    expect(elsewhere).toHaveFocus();
  });

  it("is not an Escape that something else has used", () => {
    render(<Harness value="こん" />);
    act(() => field().focus());
    fireEvent.keyDown(field(), { isComposing: true, key: "Escape" });
    expect(field()).toHaveFocus();
    const closesList = (event: Event) => event.preventDefault();
    window.addEventListener("keydown", closesList, { capture: true });
    fireEvent.keyDown(field(), { key: "Escape" });
    window.removeEventListener("keydown", closesList, { capture: true });
    expect(field()).toHaveFocus();
  });
});

describe("Composer with Enter to send", () => {
  it("sends on Enter, breaks the line on Shift+Enter", async () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(<Harness onSend={onSend} sendOnEnter />);
    await userEvent.type(field(), "One{Shift>}{Enter}{/Shift}Two{Enter}");
    expect(onSend).toHaveBeenCalledWith({ mode: "reply", text: "One\nTwo" });
  });

  it("does not send while an input method is still composing", () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(<Harness onSend={onSend} sendOnEnter value="こん" />);
    fireEvent.keyDown(field(), { isComposing: true, key: "Enter" });
    expect(onSend).not.toHaveBeenCalled();
  });
});

describe("Composer tools", () => {
  it("shows only the tools that work here", async () => {
    const onFiles = vi.fn();
    const { rerender } = render(<Harness onModeChange={undefined} />);
    expect(screen.queryByRole("button", { name: "Attach a file" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Note" })).toBeNull();
    rerender(<Harness onFiles={onFiles} onSuggest={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: "Suggest reply" })
    ).toBeInTheDocument();
    const picked = new File(["x"], "a.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Attach files"), picked);
    expect(onFiles).toHaveBeenCalledWith([picked]);
  });

  it("hosts another editor", async () => {
    const onSend = vi.fn(() => Promise.resolve());
    render(
      <Harness
        editor={({ onSubmit, value }) => (
          <button onClick={onSubmit} type="button">
            Editor with {value}
          </button>
        )}
        onSend={onSend}
        value="Hello"
      />
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Editor with Hello" })
    );
    expect(onSend).toHaveBeenCalledWith({ mode: "reply", text: "Hello" });
  });
});

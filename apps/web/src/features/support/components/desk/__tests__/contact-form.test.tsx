import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/features/support/components/desk/contact-form";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { create } = api.support.conversations;
const onStarted = vi.fn();
let slug = "";
let run = 0;

const formFor = (account: string | null, isOpen = true) => (
  <Provider>
    {isOpen ? (
      <ContactForm
        account={account}
        onStarted={onStarted}
        team={{ _id: toId("organizations", "org_1"), name: "Acme", slug }}
      />
    ) : null}
  </Provider>
);

const renderForm = (account: string | null) => render(formFor(account));

const message = () => screen.getByRole("textbox", { name: "Message" });
const send = () =>
  userEvent.click(screen.getByRole("button", { name: "Send message" }));

beforeEach(() => {
  window.sessionStorage.clear();
  run += 1;
  slug = `acme-${run}`;
  resetConvex();
  answer(create, toId("supportConversations", "conversation_1"));
  onStarted.mockReset();
});

describe("the first message to a team", () => {
  it("asks a visitor where to reply, and keeps the words while they answer", async () => {
    renderForm(null);
    await userEvent.type(message(), "Can I export this? By Monday.");
    await send();

    const email = screen.getByRole("textbox", { name: "Reply to" });
    expect(email).toHaveFocus();
    expect(
      screen.getByText("Enter your email so the team can reply.")
    ).toBeInTheDocument();
    expect(sentTo(create)).toEqual([]);
    expect(message()).toHaveValue("Can I export this? By Monday.");

    await userEvent.type(email, "ada@example.com");
    await send();
    await waitFor(() =>
      expect(onStarted).toHaveBeenCalledWith("conversation_1")
    );
    expect(sentTo(create)).toEqual([
      expect.objectContaining({
        guestEmail: "ada@example.com",
        guestId: expect.any(String),
        initialMessage: "Can I export this? By Monday.",
        subject: "Can I export this?",
      }),
    ]);
  });

  it("remembers the visitor for the next time", async () => {
    const { unmount } = renderForm(null);
    await userEvent.type(
      screen.getByRole("textbox", { name: "Reply to" }),
      "ada@example.com"
    );
    await userEvent.type(message(), "Hello.");
    await send();
    await waitFor(() => expect(onStarted).toHaveBeenCalled());
    unmount();

    renderForm(null);
    const email = screen.getByRole("textbox", { name: "Reply to" });
    expect(email).toHaveValue("ada@example.com");
    expect(email).toHaveAttribute("readonly");
  });

  it("keeps the words and the address through a reload", async () => {
    const { unmount } = renderForm(null);
    const address = () => screen.getByRole("textbox", { name: "Reply to" });
    await userEvent.type(address(), "ada@exam");
    await userEvent.type(message(), "Hello.");
    unmount();

    renderForm(null);
    expect(message()).toHaveValue("Hello.");
    expect(address()).toHaveValue("ada@exam");
    expect(address()).not.toHaveAttribute("readonly");
  });

  it("keeps what they write next, and where to answer it, when the first is stored", async () => {
    const store = answerLater(create);
    const { rerender } = renderForm(null);
    const address = () => screen.getByRole("textbox", { name: "Reply to" });
    await userEvent.type(address(), "ada@example.com");
    await userEvent.type(message(), "Hello.");
    await send();
    rerender(formFor(null, false));
    rerender(formFor(null));
    await userEvent.clear(address());
    await userEvent.type(address(), "ben@example.com");
    await userEvent.clear(message());
    await userEvent.type(message(), "Something else.");
    await store(toId("supportConversations", "conversation_1"));
    expect(message()).toHaveValue("Something else.");
    expect(address()).toHaveValue("ben@example.com");
  });

  it("asks nothing of somebody who is signed in", async () => {
    renderForm("maya@acme.example");
    expect(screen.getByRole("textbox", { name: "Reply to" })).toHaveValue(
      "maya@acme.example"
    );
    await userEvent.type(message(), "Hello.");
    await send();
    await waitFor(() => expect(sentTo(create)).toHaveLength(1));
    expect(sentTo(create)[0]).not.toHaveProperty("guestId");
  });

  it("shows the address of the account once somebody signs in", async () => {
    const { rerender } = renderForm(null);
    const address = screen.getByRole("textbox", { name: "Reply to" });
    await userEvent.type(address, "maya.priv");
    await userEvent.type(message(), "Hello.");
    await send();
    const problem = "Enter your email so the team can reply.";
    expect(screen.getByText(problem)).toBeInTheDocument();

    rerender(formFor("maya@acme.example"));
    expect(address).toHaveValue("maya@acme.example");
    expect(address).toHaveAttribute("readonly");
    expect(address).toBeValid();
    expect(screen.queryByText(problem)).toBeNull();
    expect(screen.queryByText(/We send a link to confirm it/)).toBeNull();
    await send();
    await waitFor(() => expect(sentTo(create)).toHaveLength(1));
    expect(sentTo(create)[0]).not.toHaveProperty("guestEmail");
  });

  it("keeps the words when sending fails", async () => {
    refuse(create);
    renderForm("maya@acme.example");
    await userEvent.type(message(), "Hello.");
    await send();
    await waitFor(() => expect(sentTo(create)).toHaveLength(1));
    expect(message()).toHaveValue("Hello.");
    expect(onStarted).not.toHaveBeenCalled();
  });
});

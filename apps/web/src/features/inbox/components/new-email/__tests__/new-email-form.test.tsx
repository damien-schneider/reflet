import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NewEmailForm } from "@/features/inbox/components/new-email/new-email-form";
import { toId, toOrgId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const INBOX = "/dashboard/acme/inbox";
const WRITING = `${INBOX}?new=email`;
const start = api.support.email.compose.startEmailConversation;

/** One tab, in which somebody goes from workspace to workspace. */
const openTab = () => {
  const store = createStore();
  const onStarted = vi.fn();
  const formOf = (slug: string) => (
    <Provider store={store}>
      <NewEmailForm
        key={slug}
        onStarted={onStarted}
        organization={{ _id: toOrgId(slug), name: slug, slug }}
      />
    </Provider>
  );
  const view = render(formOf("acme"));
  return {
    goTo: (slug: string) => view.rerender(formOf(slug)),
    leave: () => view.rerender(<p>Nina’s conversation</p>),
    onStarted,
  };
};

const recipient = () => screen.getByLabelText("To");
const message = () => screen.getByRole("textbox", { name: "Message" });

const writeToSofia = async () => {
  await userEvent.type(recipient(), "sofia@northwind.example");
  await userEvent.type(screen.getByLabelText("Subject"), "Contract");
  await userEvent.type(message(), "Dear Sofia");
};

beforeEach(() => {
  window.sessionStorage.clear();
  resetConvex();
  visit(WRITING);
});

afterEach(() => {
  act(() => toast.dismiss());
});

it("never offers the email of one workspace to another", async () => {
  const { goTo } = openTab();
  await writeToSofia();
  goTo("halcyon");
  expect(recipient()).toHaveValue("");
  expect(message()).toHaveValue("");
  goTo("acme");
  expect(recipient()).toHaveValue("sofia@northwind.example");
  expect(message()).toHaveValue("Dear Sofia");
});

it("starts empty again once the email is sent", async () => {
  answer(start, toId("supportConversations", "sofia"));
  const { onStarted } = openTab();
  await writeToSofia();
  await userEvent.click(screen.getByRole("button", { name: "Send email" }));
  await waitFor(() => expect(onStarted).toHaveBeenCalledWith("sofia"));
  expect(sentTo(start)).toEqual([
    {
      body: "Dear Sofia",
      organizationId: "acme",
      subject: "Contract",
      to: "sofia@northwind.example",
    },
  ]);
  expect(recipient()).toHaveValue("");
});

describe("an email that is stored late", () => {
  const NINA = `${INBOX}?conversation=nina`;

  const sendSlowly = async () => {
    const store = answerLater(start);
    render(<Toaster />);
    const tab = openTab();
    await writeToSofia();
    await userEvent.click(screen.getByRole("button", { name: "Send email" }));
    return {
      ...tab,
      store: () => store(toId("supportConversations", "sofia")),
    };
  };

  it("leaves the conversation open that somebody picked, and says it is sent", async () => {
    const { leave, onStarted, store } = await sendSlowly();
    visit(NINA);
    leave();
    await store();
    expect(onStarted).not.toHaveBeenCalled();
    expect(currentAddress()).toBe(NINA);
    expect(
      await screen.findByText("Email to sofia@northwind.example sent")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(currentAddress()).toBe(`${INBOX}?conversation=sofia`);
  });

  it("follows the address, also before the page has", async () => {
    const { onStarted, store } = await sendSlowly();
    visit(NINA);
    await store();
    expect(onStarted).not.toHaveBeenCalled();
  });

  it("does not pull anybody out of the email they write next", async () => {
    const { goTo, leave, onStarted, store } = await sendSlowly();
    leave();
    goTo("acme");
    await userEvent.clear(recipient());
    await userEvent.type(recipient(), "omar@example.com");
    await userEvent.clear(message());
    await userEvent.type(message(), "Dear Omar");
    await store();
    expect(onStarted).not.toHaveBeenCalled();
    expect(recipient()).toHaveValue("omar@example.com");
    expect(screen.getByLabelText("Subject")).toHaveValue("Contract");
    expect(message()).toHaveValue("Dear Omar");
  });

  it("does not wait for them once it is sent", async () => {
    const { goTo, leave, store } = await sendSlowly();
    leave();
    await store();
    goTo("acme");
    expect(recipient()).toHaveValue("");
    expect(message()).toHaveValue("");
  });
});

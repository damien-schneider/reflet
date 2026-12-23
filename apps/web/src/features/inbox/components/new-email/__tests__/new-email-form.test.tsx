import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeEach, expect, it, vi } from "vitest";
import { NewEmailForm } from "@/features/inbox/components/new-email/new-email-form";
import { toId, toOrgId } from "@/lib/convex-helpers";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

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
        organizationId={toOrgId(slug)}
      />
    </Provider>
  );
  const view = render(formOf("acme"));
  return { goTo: (slug: string) => view.rerender(formOf(slug)), onStarted };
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

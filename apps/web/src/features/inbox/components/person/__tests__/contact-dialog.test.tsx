import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ContactDialog } from "@/features/inbox/components/person/contact-dialog";
import { inboxConversation } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { changeGuestEmail } = api.support.inbox.contact;

beforeEach(() => resetConvex());

afterEach(() => {
  act(() => toast.dismiss());
});

it.each([
  {
    confirmationRequired: true,
    retriesLastReply: true,
    says: "Saved. We asked them to confirm it. Your last reply is emailed once they do.",
  },
  {
    confirmationRequired: true,
    retriesLastReply: false,
    says: "Saved. We asked them to confirm it. Your next reply is emailed once they do.",
  },
  {
    confirmationRequired: false,
    retriesLastReply: true,
    says: "Saved. Your last reply is on its way there.",
  },
  {
    confirmationRequired: false,
    retriesLastReply: false,
    says: "Saved. Your next reply goes there.",
  },
])("says “$says”", async ({ says, ...result }) => {
  answer(changeGuestEmail, result);
  render(
    <>
      <Toaster />
      <ContactDialog
        conversation={inboxConversation("zoe", {
          guestEmail: "zoe@exmaple.com",
        })}
        isOpen
        onClose={vi.fn()}
      />
    </>
  );
  const email = screen.getByRole("textbox", { name: "Email" });
  await userEvent.clear(email);
  await userEvent.type(email, "zoe@example.com");
  await userEvent.click(screen.getByRole("button", { name: "Save address" }));
  expect(await screen.findByText(says)).toBeInTheDocument();
  expect(sentTo(changeGuestEmail)).toEqual([
    { conversationId: "zoe", email: "zoe@example.com" },
  ]);
});

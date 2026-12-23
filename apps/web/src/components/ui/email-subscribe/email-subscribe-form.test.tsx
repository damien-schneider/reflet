import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { expect, it, vi } from "vitest";
import { EmailSubscribeForm } from "@/components/ui/email-subscribe/email-subscribe-form";

const email = () => screen.getByRole("textbox", { name: "Your email" });
const subscribe = () =>
  userEvent.click(screen.getByRole("button", { name: "Subscribe" }));

it("says that nothing comes before the address is confirmed", async () => {
  const onSubscribe = vi.fn(() => Promise.resolve());
  render(<EmailSubscribeForm onSubscribe={onSubscribe} />);
  await userEvent.type(email(), "ada@example.com");
  await subscribe();
  expect(onSubscribe).toHaveBeenCalledWith("ada@example.com");
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Open the email we sent to ada@example.com and confirm."
  );
});

it("keeps the address and says why it did not work", async () => {
  render(
    <EmailSubscribeForm
      onSubscribe={() =>
        Promise.reject(new ConvexError("Try again in an hour."))
      }
    />
  );
  await userEvent.type(email(), "ada@example.com");
  await subscribe();
  expect(await screen.findByText("Try again in an hour.")).toBeInTheDocument();
  expect(email()).toHaveValue("ada@example.com");
  expect(email()).toHaveAttribute("aria-invalid", "true");
});

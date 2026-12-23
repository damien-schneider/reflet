import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ContactConfirmation } from "@/features/support/components/thread-link/contact-confirmation";
import { ThreadLinkView } from "@/features/support/components/thread-link/thread-link-view";
import { answer, answerPart, refuse, resetConvex } from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { confirmContact } = api.support.email.contacts;
const { resolve } = api.support.thread_links;

beforeEach(() => {
  resetConvex();
  visit("/support/confirm?token=t1");
});

const goesTo = (name: string) =>
  screen.getByRole("link", { name }).getAttribute("href");

it("leads back to the company once the address is confirmed", async () => {
  answer(confirmContact, { orgName: "Acme", orgSlug: "acme" });
  render(<ContactConfirmation />);
  expect(
    await screen.findByRole("heading", { name: "Email confirmed" })
  ).toBeVisible();
  expect(goesTo("Go to support")).toBe("/acme/support");
});

it.each(["/support/confirm?token=used", "/support/confirm"])(
  "says how to get a new link when %s does nothing",
  async (address) => {
    visit(address);
    refuse(confirmContact);
    render(<ContactConfirmation />);
    expect(
      await screen.findByRole("heading", { name: "This link no longer works" })
    ).toBeVisible();
    expect(screen.getByText(/write to them again/)).toBeVisible();
  }
);

it("tells what to do with a link to a conversation that is wrong", () => {
  answer(resolve, null);
  render(<ThreadLinkView token="nope" />);
  expect(screen.getByText(/Open the latest email/)).toBeVisible();
  expect(goesTo("Go to Reflet")).toBe("/");
});

it("leads to the company when its conversation is gone", () => {
  answerPart(resolve, {
    organization: { name: "Acme", slug: "acme" },
  });
  answer(api.support.conversations.get, null);
  answerPart(api.organizations.queries.getBySlug, {
    name: "Acme",
    portal: { cover: "none" },
    slug: "acme",
  });
  render(<ThreadLinkView token="t1" />);
  expect(
    screen.getByRole("heading", { name: /conversation isn’t here/ })
  ).toBeVisible();
  expect(goesTo("Go to Acme")).toBe("/acme");
});

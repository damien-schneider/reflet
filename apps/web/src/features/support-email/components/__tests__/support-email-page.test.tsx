import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testId } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { ProjectContext } from "@/features/project/components/project-context";
import { SupportEmailPage } from "@/features/support-email/components/support-email-page";
import type {
  SendingDomain,
  SupportEmailSettings,
} from "@/features/support-email/lib/support-email-types";

const { answers, mutate } = vi.hoisted(() => ({
  answers: new Map<string, unknown>(),
  mutate: vi.fn<(name: string, args: unknown) => Promise<null>>(),
}));

vi.mock("convex/react", () => ({
  useMutation: (reference: FunctionReference<"mutation">) => (args: unknown) =>
    mutate(getFunctionName(reference), args),
  useQuery: (reference: FunctionReference<"query">) =>
    answers.get(getFunctionName(reference)),
}));
vi.mock("@/features/dashboard/components/section-bar", () => ({
  SectionBar: () => null,
}));

const ORG = testId("organizations", "org");
const ADDRESS = "acme-1234@inbox.reflet.app";
const DOMAIN: SendingDomain = {
  _id: testId("supportSendingDomains", "domain"),
  domain: "support.acme.com",
  error: undefined,
  fromLocalPart: "help",
  lastCheckedAt: 0,
  records: [
    {
      name: "send.support",
      record: "SPF",
      status: "verified",
      type: "TXT",
      value: "v=spf1",
    },
    {
      name: "resend._domainkey.support",
      record: "DKIM",
      status: "pending",
      type: "TXT",
      value: "p=MIG",
    },
  ],
  status: "pending",
};

const renderPage = (
  settings: Partial<SupportEmailSettings> = {},
  { isAdmin = true, supportEnabled = true } = {}
) => {
  answers.set("support/email/settings:get", {
    domain: null,
    isPro: true,
    ...settings,
  });
  answers.set("support/settings:get", { supportEnabled });
  answers.set("support/email/compose:getOutboundStatus", {
    composeBlocker: settings.sendingPausedAt ? "paused" : undefined,
    pauseReason: settings.sendingPauseReason,
  });
  render(
    <ProjectContext
      value={{
        isAdmin,
        isOwner: isAdmin,
        organizationId: ORG,
        orgSlug: "acme",
      }}
    >
      <SupportEmailPage />
    </ProjectContext>
  );
};

beforeEach(() => {
  answers.clear();
  vi.clearAllMocks();
  mutate.mockResolvedValue(null);
});

describe("SupportEmailPage", () => {
  it("starts with one thing to do", async () => {
    renderPage();
    expect(screen.getByText("Create the address above first.")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Create the address" })
    );
    expect(mutate).toHaveBeenCalledWith(
      "support/email/settings:createInboundAlias",
      { organizationId: ORG }
    );
  });

  it("saves the mailbox that forwards, and says why it could not", async () => {
    mutate.mockRejectedValue(new ConvexError("Enter a valid email address."));
    renderPage({ inboundAddress: ADDRESS });
    const field = screen.getByRole("textbox", {
      name: "Address your customers write to",
    });
    await userEvent.type(field, "nope{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter a valid email address."
    );
    expect(field).toHaveValue("nope");
  });

  it("sends a test, and is done when it comes back", async () => {
    renderPage({
      forwardingAddress: "help@acme.com",
      inboundAddress: ADDRESS,
    });
    await userEvent.click(screen.getByRole("button", { name: "Send a test" }));
    expect(
      await screen.findByText(/We sent a test to help@acme.com/)
    ).toBeVisible();
  });

  it("passes on what Gmail asks, until forwarding works", () => {
    renderPage({
      gmailConfirmation: {
        confirmationUrl: "https://mail.google.com/confirm",
        excerpt: "Please confirm",
        receivedAt: 0,
        subject: "Gmail Forwarding Confirmation",
      },
      inboundAddress: ADDRESS,
    });
    expect(
      screen.getByRole("link", { name: "Confirm in Gmail" })
    ).toHaveAttribute("href", "https://mail.google.com/confirm");
  });

  it("names the record that is missing", () => {
    renderPage({ domain: DOMAIN, inboundAddress: ADDRESS });
    expect(
      screen.getByText(
        "1 of 2 records found. Still missing: TXT resend._domainkey.support."
      )
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Copy value p=MIG" })
    ).toBeVisible();
  });

  it("hides the records of a verified domain and asks before removing it", async () => {
    renderPage({ domain: { ...DOMAIN, status: "verified" } });
    expect(screen.queryByRole("table")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove domain" })
    );
    expect(mutate).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog", {
      name: "Remove support.acme.com?",
    });
    expect(dialog).toHaveTextContent("get a link to your reply instead");
  });

  it("says once what Pro adds", () => {
    renderPage({ isPro: false });
    expect(
      screen.getByText("Sending from your own domain is part of Pro.")
    ).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Subdomain" })).toBeNull();
  });

  it("warns that emails are turned away while the inbox is closed", async () => {
    renderPage({}, { supportEnabled: false });
    await userEvent.click(
      screen.getByRole("button", { name: "Accept messages" })
    );
    expect(mutate).toHaveBeenCalledWith("support/settings:update", {
      organizationId: ORG,
      supportEnabled: true,
    });
  });

  it("says why sending is paused", () => {
    renderPage({ sendingPausedAt: 1, sendingPauseReason: "bounce_rate" });
    expect(screen.getByText(/too many replies bounced/)).toBeVisible();
  });

  it("shows a member who to ask instead of dead controls", () => {
    renderPage({}, { isAdmin: false });
    expect(
      screen.getByText("Read only. Ask an admin to set up support email.")
    ).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
  });
});

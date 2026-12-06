import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WebhookCleanupNotice } from "./webhook-cleanup-notice";

const ERROR =
  "Reflet couldn't remove its webhook from acme/old (GitHub answered 403 Forbidden). Delete it in that repository's Settings → Webhooks.";

describe("WebhookCleanupNotice", () => {
  it("tells an admin which webhook to delete and lets them dismiss it", async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(
      <WebhookCleanupNotice error={ERROR} isAdmin onDismiss={onDismiss} />
    );

    expect(screen.getByText(ERROR)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("does not offer members a dismiss they aren't allowed to use", () => {
    render(
      <WebhookCleanupNotice error={ERROR} isAdmin={false} onDismiss={vi.fn()} />
    );

    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });
});

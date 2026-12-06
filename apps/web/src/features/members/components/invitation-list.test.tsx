import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockCancelInvitation = vi.fn();
const mockResendInvitation = vi.fn().mockResolvedValue(undefined);

vi.mock("convex/react", () => ({
  useMutation: (ref: string) => {
    if (ref === "invitations:cancel") {
      return mockCancelInvitation;
    }
    if (ref === "invitations:resend") {
      return mockResendInvitation;
    }
    return vi.fn();
  },
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    organizations: {
      invitation_actions: {
        cancel: "invitations:cancel",
        resend: "invitations:resend",
      },
    },
  },
}));

vi.mock("@phosphor-icons/react", () => ({
  ArrowClockwise: ({ className }: { className?: string }) => (
    <span className={className} data-testid="icon-refresh" />
  ),
  Check: ({ className }: { className?: string }) => (
    <span className={className} data-testid="icon-check" />
  ),
}));

vi.mock("@ctrl-ui/react/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    ...rest
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    [key: string]: unknown;
  }) => (
    <button disabled={disabled} onClick={onClick} type="button">
      {children}
    </button>
  ),
}));

import { InvitationList } from "./invitation-list";

afterEach(() => {
  vi.clearAllMocks();
});

const makeInvitation = (
  overrides: Partial<{
    _id: string;
    _creationTime: number;
    email: string;
    expiresAt: number;
    role: "owner" | "admin" | "member";
    lastSentAt: number;
  }> = {}
) => ({
  _creationTime: overrides._creationTime ?? Date.now() - 120_000,
  _id: overrides._id ?? ("inv1" as never),
  email: overrides.email ?? "invite@example.com",
  expiresAt: overrides.expiresAt ?? Date.now() + 86_400_000,
  lastSentAt: overrides.lastSentAt,
  role: overrides.role ?? ("member" as const),
});

describe("InvitationList", () => {
  it("returns null when invitations is undefined", () => {
    const { container } = render(<InvitationList invitations={undefined} />);
    expect(container.innerHTML).toBe("");
  });

  it("returns null when invitations is empty", () => {
    const { container } = render(<InvitationList invitations={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders invitation email and role", () => {
    render(<InvitationList invitations={[makeInvitation()]} />);
    expect(screen.getByText("invite@example.com")).toBeInTheDocument();
    expect(screen.getByText(/Invited as member/)).toBeInTheDocument();
  });

  it("flags an invitation whose link has expired", () => {
    render(
      <InvitationList
        invitations={[
          makeInvitation({ email: "late@example.com", expiresAt: Date.now() }),
          makeInvitation({ _id: "inv2", email: "fresh@example.com" }),
        ]}
      />
    );
    expect(screen.getAllByText(/Expired, resend to renew/)).toHaveLength(1);
    expect(
      screen.getByText("late@example.com").parentElement
    ).toHaveTextContent("Expired");
  });

  it("calls cancelInvitation when Cancel is clicked", async () => {
    const user = userEvent.setup();
    render(<InvitationList invitations={[makeInvitation({ _id: "inv1" })]} />);
    await user.click(screen.getByText("Cancel"));
    expect(mockCancelInvitation).toHaveBeenCalledWith({
      invitationId: "inv1",
    });
  });

  it("shows cooldown text when within cooldown period", () => {
    const invitation = makeInvitation({
      _creationTime: Date.now() - 10_000,
      lastSentAt: Date.now() - 10_000,
    });
    render(<InvitationList invitations={[invitation]} />);
    expect(screen.getByText(/Resend in \d+s/)).toBeInTheDocument();
  });

  it("calls resendInvitation on Resend click", async () => {
    const user = userEvent.setup();
    const invitation = makeInvitation({
      _creationTime: Date.now() - 120_000,
      _id: "inv1",
    });
    render(<InvitationList invitations={[invitation]} />);
    await user.click(screen.getByText("Resend"));
    expect(mockResendInvitation).toHaveBeenCalledWith({
      invitationId: "inv1",
    });
  });
});

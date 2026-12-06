import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockUseQuery = vi.fn();

vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    changelog: {
      subscriptions: {
        getAnnouncementAudience: "changelog_subscriptions:audience",
      },
    },
    integrations: {
      github: {
        queries: {
          getConnectionStatus: "github:getConnectionStatus",
        },
      },
    },
    organizations: {
      queries: { get: "organizations:get" },
    },
  },
}));

vi.mock("@phosphor-icons/react", () => ({
  CalendarBlank: ({ className }: { className?: string }) => (
    <svg className={className} data-testid="calendar-icon" />
  ),
  CheckCircle: ({ className }: { className?: string }) => (
    <svg className={className} data-testid="check-circle-icon" />
  ),
  GithubLogo: ({ className }: { className?: string }) => (
    <svg className={className} data-testid="github-icon" />
  ),
  PaperPlaneTilt: ({ className }: { className?: string }) => (
    <svg className={className} data-testid="paper-plane-icon" />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a className={className} data-testid="next-link" href={href}>
      {children}
    </a>
  ),
}));

vi.mock("@ctrl-ui/react/ui/badge", () => ({
  Badge: ({
    children,
    variant,
    className,
  }: {
    children: React.ReactNode;
    variant?: string;
    className?: string;
  }) => (
    <span className={className} data-variant={variant}>
      {children}
    </span>
  ),
}));

vi.mock("@ctrl-ui/react/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    variant,
    size,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
  }) => (
    <button
      data-size={size}
      data-variant={variant}
      disabled={disabled}
      onClick={onClick}
      type="button"
      {...props}
    >
      {children}
    </button>
  ),
}));

vi.mock("@ctrl-ui/react/ui/spinner", () => ({
  Spinner: () => <span data-testid="spinner" />,
}));

vi.mock("@ctrl-ui/react/ui/dialog", () => ({
  Dialog: ({
    children,
    open,
    onOpenChange,
  }: {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (val: boolean) => void;
  }) =>
    open ? (
      <div data-testid="dialog" onClick={() => onOpenChange(false)}>
        {children}
      </div>
    ) : null,
  DialogBody: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogContent: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div className={className} data-testid="dialog-content">
      {children}
    </div>
  ),
  DialogDescription: ({ children }: { children: React.ReactNode }) => (
    <p data-testid="dialog-description">{children}</p>
  ),
  DialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-footer">{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-header">{children}</div>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2 data-testid="dialog-title">{children}</h2>
  ),
}));

import { PublishConfirmDialog } from "./publish-confirm-dialog";

afterEach(() => {
  vi.clearAllMocks();
});

const ORG_ID = "org123" as Id<"organizations">;

describe("PublishConfirmDialog", () => {
  const defaultProps = {
    isSubmitting: false,
    onConfirm: vi.fn(),
    onOpenChange: vi.fn(),
    open: true,
    organizationId: ORG_ID,
    orgSlug: "test-org",
    title: "Big Update",
    version: "2.0.0",
  };

  beforeEach(() => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "organizations:get") {
        return { changelogSettings: {} };
      }
      if (queryName === "github:getConnectionStatus") {
        return { hasRepository: false, isConnected: false };
      }
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: true, subscriberCount: 0 };
      }
    });
  });

  it("displays release title", () => {
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(screen.getByText("Big Update")).toBeInTheDocument();
  });

  it("displays version badge", () => {
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(screen.getByText("2.0.0")).toBeInTheDocument();
  });

  it("shows Untitled release when title is empty", () => {
    render(<PublishConfirmDialog {...defaultProps} title="" />);
    expect(screen.getByText("Untitled release")).toBeInTheDocument();
  });

  it("shows zero subscribers message", () => {
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(screen.getByText("No subscribers to notify")).toBeInTheDocument();
  });

  it("shows subscriber count when there are subscribers", () => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: true, subscriberCount: 5 };
      }
      if (queryName === "organizations:get") {
        return { changelogSettings: {} };
      }
      if (queryName === "github:getConnectionStatus") {
        return { isConnected: false };
      }
    });
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(
      screen.getByText("Notify 5 subscribers via email")
    ).toBeInTheDocument();
  });

  it("shows singular subscriber text for 1 subscriber", () => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: true, subscriberCount: 1 };
      }
      if (queryName === "organizations:get") {
        return { changelogSettings: {} };
      }
      if (queryName === "github:getConnectionStatus") {
        return { isConnected: false };
      }
    });
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(
      screen.getByText("Notify 1 subscriber via email")
    ).toBeInTheDocument();
  });

  it("does not promise subscriber emails the plan will not send", () => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: false, subscriberCount: 5 };
      }
    });
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(
      screen.getByText(/5 subscribers won’t be emailed/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Notify 5 subscribers/)).not.toBeInTheDocument();
    expect(screen.getByText("Upgrade").closest("a")).toHaveAttribute(
      "href",
      "/dashboard/test-org/project/billing"
    );
  });

  it("does not promise a second email when republishing an announced release", () => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: true, subscriberCount: 5 };
      }
    });
    render(<PublishConfirmDialog {...defaultProps} alreadyAnnounced />);
    expect(
      screen.getByText(/subscribers won’t be emailed again/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Notify 5 subscribers/)).not.toBeInTheDocument();
  });

  it("shows GitHub integration when push is enabled and connected", () => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "organizations:get") {
        return {
          changelogSettings: { pushToGithubOnPublish: true },
          role: "owner",
        };
      }
      if (queryName === "github:getConnectionStatus") {
        return {
          hasRepository: true,
          isConnected: true,
          repositoryFullName: "org/repo",
        };
      }
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: true, subscriberCount: 0 };
      }
    });
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(
      screen.getByText(/Create GitHub Release on org\/repo/)
    ).toBeInTheDocument();
  });

  it("shows warning when GitHub push enabled but not connected", () => {
    mockUseQuery.mockImplementation((queryName: string) => {
      if (queryName === "organizations:get") {
        return {
          changelogSettings: { pushToGithubOnPublish: true },
          role: "owner",
        };
      }
      if (queryName === "github:getConnectionStatus") {
        return { hasRepository: false, isConnected: false };
      }
      if (queryName === "changelog_subscriptions:audience") {
        return { emailsEnabled: true, subscriberCount: 0 };
      }
    });
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(
      screen.getByText(/GitHub push enabled but no repo connected/)
    ).toBeInTheDocument();
    expect(screen.getByText("Connect repository").closest("a")).toHaveAttribute(
      "href",
      "/dashboard/test-org/project/github"
    );
  });

  it("disables Publish button when isSubmitting", () => {
    render(<PublishConfirmDialog {...defaultProps} isSubmitting />);
    expect(screen.getByText("Publish")).toBeDisabled();
  });

  it("does not disable Publish button when not submitting", () => {
    render(<PublishConfirmDialog {...defaultProps} />);
    expect(screen.getByText("Publish")).not.toBeDisabled();
  });
});

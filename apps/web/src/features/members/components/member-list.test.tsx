import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const mockUpdateRole = vi.fn();

vi.mock("convex/react", () => ({
  useMutation: () => mockUpdateRole,
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: { organizations: { members: { updateRole: "members:updateRole" } } },
}));

vi.mock("@phosphor-icons/react", () => ({
  Crown: () => <span data-testid="icon-crown" />,
  DotsThreeVertical: () => <span data-testid="icon-dots" />,
  Shield: () => <span data-testid="icon-shield" />,
  SignOut: () => <span data-testid="icon-sign-out" />,
  Trash: () => <span data-testid="icon-trash" />,
  User: () => <span data-testid="icon-user" />,
}));

vi.mock("@ctrl-ui/react/ui/avatar", () => ({
  Avatar: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="avatar">{children}</div>
  ),
  AvatarFallback: ({ children }: { children: React.ReactNode }) => (
    <span data-testid="avatar-fallback">{children}</span>
  ),
  AvatarImage: ({ src }: { src?: string }) => (
    <img alt="" data-testid="avatar-image" src={src} />
  ),
}));

vi.mock("@ctrl-ui/react/ui/badge", () => ({
  Badge: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <span className={className} data-testid="badge">
      {children}
    </span>
  ),
}));

vi.mock("@ctrl-ui/react/ui/button", () => ({
  Button: ({
    children,
    onClick,
    ...props
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    [key: string]: unknown;
  }) => (
    <button onClick={onClick} type="button">
      {children}
    </button>
  ),
}));

vi.mock("@ctrl-ui/react/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-menu">{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-content">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    className,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
  }) => (
    <button className={className} onClick={onClick} type="button">
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr data-testid="dropdown-separator" />,
  DropdownMenuTrigger: ({
    render,
  }: {
    render: (props: Record<string, unknown>) => React.ReactNode;
  }) => <div data-testid="dropdown-trigger">{render({})}</div>,
}));

import { MemberList } from "./member-list";

const OWNER = { _id: "owner-membership" as never, role: "owner" as const };
const ADMIN = { _id: "admin-membership" as never, role: "admin" as const };

const makeMember = (
  overrides: Partial<{
    _id: string;
    role: "owner" | "admin" | "member";
    user: { name: string | null; email: string | null; image: string | null };
  }> = {}
) => ({
  _id: overrides._id ?? ("m1" as never),
  role: overrides.role ?? "member",
  user: overrides.user ?? {
    email: "john@example.com",
    image: "https://example.com/avatar.jpg",
    name: "John Doe",
  },
});

describe("MemberList", () => {
  it("renders member name and email", () => {
    render(
      <MemberList
        members={[makeMember()]}
        onRemoveMember={vi.fn()}
        viewer={null}
      />
    );
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
  });

  it("renders initials from name", () => {
    render(
      <MemberList
        members={[makeMember()]}
        onRemoveMember={vi.fn()}
        viewer={null}
      />
    );
    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("falls back to email when name is null", () => {
    const member = makeMember({
      user: { email: "jane@test.com", image: null, name: null },
    });
    render(
      <MemberList members={[member]} onRemoveMember={vi.fn()} viewer={null} />
    );
    expect(screen.getAllByText("jane@test.com")).toHaveLength(2);
  });

  it("falls back to Unknown when name and email are null", () => {
    const member = makeMember({
      user: { email: null, image: null, name: null },
    });
    render(
      <MemberList members={[member]} onRemoveMember={vi.fn()} viewer={null} />
    );
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });

  it("renders role badge", () => {
    render(
      <MemberList
        members={[makeMember({ role: "admin" })]}
        onRemoveMember={vi.fn()}
        viewer={null}
      />
    );
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("gives plain members no actions on other people", () => {
    render(
      <MemberList
        members={[makeMember({ role: "member" })]}
        onRemoveMember={vi.fn()}
        viewer={{ _id: "me" as never, role: "member" }}
      />
    );
    expect(screen.queryByTestId("dropdown-menu")).toBeNull();
  });

  it("does not show dropdown for owner role members", () => {
    render(
      <MemberList
        members={[makeMember({ role: "owner" })]}
        onRemoveMember={vi.fn()}
        viewer={OWNER}
      />
    );
    expect(screen.queryByTestId("dropdown-menu")).toBeNull();
  });

  it("shows Demote to member for admins", () => {
    render(
      <MemberList
        members={[makeMember({ role: "admin" })]}
        onRemoveMember={vi.fn()}
        viewer={OWNER}
      />
    );
    expect(screen.getByText("Demote to member")).toBeInTheDocument();
  });

  it("lets an admin remove a plain member but not change roles", async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(
      <MemberList
        members={[
          makeMember({ _id: "m1", role: "member" }),
          makeMember({
            _id: "m2",
            role: "admin",
            user: { email: "ada@example.com", image: null, name: "Ada" },
          }),
        ]}
        onRemoveMember={onRemove}
        viewer={ADMIN}
      />
    );
    expect(screen.getAllByTestId("dropdown-menu")).toHaveLength(1);
    expect(screen.queryByText("Promote to admin")).toBeNull();
    await user.click(screen.getByText("Remove"));
    expect(onRemove).toHaveBeenCalledWith({
      id: "m1",
      isSelf: false,
      name: "John Doe",
    });
  });

  it("offers a non-owner a way to leave from their own row", async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(
      <MemberList
        members={[makeMember({ _id: "me", role: "member" })]}
        onRemoveMember={onRemove}
        viewer={{ _id: "me" as never, role: "member" }}
      />
    );
    expect(screen.getByText("(you)")).toBeInTheDocument();
    await user.click(screen.getByText("Leave organization"));
    expect(onRemove).toHaveBeenCalledWith({
      id: "me",
      isSelf: true,
      name: "John Doe",
    });
  });

  it("calls updateRole when promote/demote clicked", async () => {
    const user = userEvent.setup();
    render(
      <MemberList
        members={[makeMember({ _id: "m1", role: "member" })]}
        onRemoveMember={vi.fn()}
        viewer={OWNER}
      />
    );
    await user.click(screen.getByText("Promote to admin"));
    expect(mockUpdateRole).toHaveBeenCalledWith({
      memberId: "m1",
      role: "admin",
    });
  });
});

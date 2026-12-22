import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({
  address: undefined as { slug: string } | undefined,
}));
const create = vi.hoisted(() => vi.fn());
const remember = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock("convex/react", () => ({
  useMutation: () => create,
  useQuery: (_query: unknown, args: unknown) =>
    args === "skip" ? undefined : server.address,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => remember,
}));

import { CreateWorkspaceForm } from "@/features/organizations/components/create/create-workspace-form";

const field = () =>
  screen.getByRole("textbox", { name: "Name of your product or team" });

beforeEach(() => {
  vi.clearAllMocks();
  server.address = undefined;
  create.mockResolvedValue({ id: "org1", slug: "acme" });
});

describe("CreateWorkspaceForm", () => {
  it("asks for a name in the field, and stops asking once you type", async () => {
    render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "   {Enter}");
    expect(create).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a name first")).toBeVisible();
    expect(field()).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(field(), "Acme");
    expect(screen.queryByText("Enter a name first")).not.toBeInTheDocument();
  });

  it("creates it at the address on screen and opens its setup", async () => {
    server.address = { slug: "acme-2" };
    create.mockResolvedValue({ id: "org1", slug: "acme-2" });
    const onCreated = vi.fn();
    render(<CreateWorkspaceForm onCreated={onCreated} />);
    await userEvent.type(field(), " Acme ");
    expect(await screen.findByText(/acme-2/)).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/dashboard/acme-2/start")
    );
    expect(create).toHaveBeenCalledWith({ name: "Acme", slug: "acme-2" });
    expect(remember).toHaveBeenCalledWith("org1");
    expect(onCreated).toHaveBeenCalledOnce();
  });

  it("keeps the name and says so when it fails", async () => {
    create.mockRejectedValue(new Error("offline"));
    render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "Acme{Enter}");
    expect(
      await screen.findByText("Couldn’t create the workspace. Try again.")
    ).toBeVisible();
    expect(field()).toHaveValue("Acme");
    expect(
      screen.getByRole("button", { name: "Create workspace" })
    ).toBeEnabled();
  });
});
